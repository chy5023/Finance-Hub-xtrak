import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertExpenseSchema, insertCategorySchema, insertHouseholdMemberSchema } from "@shared/schema";
import { z } from "zod";
import OpenAI from "openai";
import { getUncachableStripeClient, getStripePublishableKey } from "./stripeClient";
import { authStorage } from "./replit_integrations/auth/storage";
import { users } from "@shared/models/auth";
import { db } from "./db";
import { eq, sql } from "drizzle-orm";

const ADMIN_USER_IDS = ["1387883"];

function isAdmin(userId: string): boolean {
  return ADMIN_USER_IDS.includes(userId);
}

async function hasActiveSubscription(userId: string): Promise<boolean> {
  if (isAdmin(userId)) return true;

  let sub = await storage.getSubscription(userId);
  if (!sub) {
    const trialStart = new Date();
    const trialEnd = new Date(trialStart);
    trialEnd.setDate(trialEnd.getDate() + 7);
    sub = await storage.createSubscription({
      userId,
      plan: "trial",
      status: "active",
      trialStartDate: trialStart,
      trialEndDate: trialEnd,
    });
  }

  if (sub.plan === "trial" && sub.status === "active") {
    if (sub.trialEndDate && new Date(sub.trialEndDate) < new Date()) {
      await storage.updateSubscription(userId, { status: "expired" });
      return false;
    }
    return true;
  }

  if (sub.plan !== "trial" && sub.status === "active") {
    return true;
  }

  return false;
}

async function requireActiveSubscription(req: any, res: any, next: any) {
  try {
    const userId = req.user.claims.sub;
    const active = await hasActiveSubscription(userId);
    if (!active) {
      return res.status(403).json({ message: "subscription_required" });
    }
    next();
  } catch (error) {
    return res.status(500).json({ message: "Failed to check subscription" });
  }
}

const createExpenseSchema = insertExpenseSchema.omit({ userId: true });
const updateExpenseSchema = createExpenseSchema.partial();

const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  parentId: z.string().nullable().optional(),
  icon: z.string().default("receipt"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#22c55e"),
});

const createStoreSchema = z.object({
  name: z.string().min(1).max(100),
  defaultCategoryId: z.string().nullable().optional(),
});

const expenseItemSchema = z.object({
  categoryId: z.string().nullable().optional(),
  amount: z.string().or(z.number()).transform(val => String(val)),
  currency: z.string().min(3).max(3).nullable().optional(),
  note: z.string().nullable().optional(),
});

const preferencesSchema = z.object({
  language: z.string().min(2).max(10),
  defaultCurrency: z.string().length(3),
});

const subscribeSchema = z.object({
  plan: z.enum(["monthly", "yearly"]),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  app.get("/api/health", (_req, res) => {
    res.send(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Xtrak Health</title></head><body style="font-family:system-ui;padding:20px;text-align:center;"><h2 style="color:#0d9488;">Xtrak is running</h2><p>Server time: ${new Date().toISOString()}</p><p>If you can see this page, the server is reachable from your device.</p><p><a href="/" style="color:#0d9488;">Go to app</a></p></body></html>`);
  });

  // ---- ONE-TIME DATA MIGRATION (admin only) ----
  app.post("/api/admin/migrate-data", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      if (!isAdmin(userId)) {
        return res.status(403).json({ message: "Admin only" });
      }
      const { migrateData } = await import("./migrate-data");
      const result = await migrateData();
      console.log("[MIGRATION]", result);
      res.json({ result });
    } catch (error: any) {
      console.error("[MIGRATION ERROR]", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ---- EXPENSES ----
  app.get("/api/expenses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const items = await storage.getExpenses(userId);
      const withItems = await Promise.all(
        items.map(async (exp) => {
          const expItems = await storage.getExpenseItems(exp.id);
          const { receiptImage, ...rest } = exp;
          return { ...rest, receiptImage: receiptImage ? true : null, items: expItems };
        })
      );
      res.json(withItems);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      res.status(500).json({ message: "Failed to fetch expenses" });
    }
  });

  app.post("/api/expenses", isAuthenticated, requireActiveSubscription, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { items: splitItems, ...expenseData } = req.body;
      const parsed = createExpenseSchema.parse(expenseData);

      if (parsed.memberId) {
        const sub = await storage.getSubscription(userId);
        if (!sub || sub.accountType === "single") {
          return res.status(400).json({ message: "Single accounts cannot assign expenses to members" });
        }
        const member = await storage.getHouseholdMember(parsed.memberId);
        if (!member || member.userId !== userId) {
          return res.status(400).json({ message: "Invalid household member" });
        }
      }

      const expense = await storage.createExpense({
        ...parsed,
        userId,
        date: parsed.date ? new Date(parsed.date) : new Date(),
      });

      let createdItems: any[] = [];
      if (splitItems && Array.isArray(splitItems) && splitItems.length > 0) {
        for (const item of splitItems) {
          const parsedItem = expenseItemSchema.parse(item);
          const created = await storage.createExpenseItem({
            ...parsedItem,
            expenseId: expense.id,
          });
          createdItems.push(created);
        }
      }

      res.json({ ...expense, items: createdItems });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating expense:", error);
      res.status(500).json({ message: "Failed to create expense" });
    }
  });

  app.patch("/api/expenses/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getExpense(req.params.id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Expense not found" });
      }
      const { items: splitItems, ...expenseData } = req.body;
      const parsed = updateExpenseSchema.parse(expenseData);

      if (parsed.memberId) {
        const sub = await storage.getSubscription(userId);
        if (!sub || sub.accountType === "single") {
          return res.status(400).json({ message: "Single accounts cannot assign expenses to members" });
        }
        const member = await storage.getHouseholdMember(parsed.memberId);
        if (!member || member.userId !== userId) {
          return res.status(400).json({ message: "Invalid household member" });
        }
      }

      const data: any = { ...parsed };
      if (data.date) data.date = new Date(data.date);
      const updated = await storage.updateExpense(req.params.id, data);

      if (splitItems && Array.isArray(splitItems)) {
        await storage.deleteExpenseItems(req.params.id);
        const createdItems: any[] = [];
        for (const item of splitItems) {
          const parsedItem = expenseItemSchema.parse(item);
          const created = await storage.createExpenseItem({
            ...parsedItem,
            expenseId: req.params.id,
          });
          createdItems.push(created);
        }
        return res.json({ ...updated, items: createdItems });
      }

      const expItems = await storage.getExpenseItems(req.params.id);
      res.json({ ...updated, items: expItems });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating expense:", error);
      res.status(500).json({ message: "Failed to update expense" });
    }
  });

  app.get("/api/expenses/:id/receipt", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const expense = await storage.getExpense(req.params.id);
      if (!expense || expense.userId !== userId) {
        return res.status(404).json({ message: "Expense not found" });
      }
      if (!expense.receiptImage) {
        return res.status(404).json({ message: "No receipt image" });
      }
      res.json({ receiptImage: expense.receiptImage });
    } catch (error) {
      console.error("Error fetching receipt:", error);
      res.status(500).json({ message: "Failed to fetch receipt" });
    }
  });

  app.delete("/api/expenses/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getExpense(req.params.id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Expense not found" });
      }
      await storage.deleteExpense(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting expense:", error);
      res.status(500).json({ message: "Failed to delete expense" });
    }
  });

  // ---- CATEGORIES ----
  app.get("/api/categories", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let cats = await storage.getCategories(userId);
      if (cats.length === 0) {
        const parentDefaults = [
          { name: "Food & Dining", icon: "utensils", color: "#22c55e", userId, isDefault: true },
          { name: "Household", icon: "home", color: "#3b82f6", userId, isDefault: true },
          { name: "Transportation", icon: "car", color: "#f59e0b", userId, isDefault: true },
          { name: "Shopping", icon: "shopping-bag", color: "#8b5cf6", userId, isDefault: true },
          { name: "Entertainment", icon: "film", color: "#ec4899", userId, isDefault: true },
          { name: "Energy & Telecom", icon: "zap", color: "#ef4444", userId, isDefault: true },
          { name: "Health", icon: "heart", color: "#06b6d4", userId, isDefault: true },
        ];
        const parentMap: Record<string, string> = {};
        for (const d of parentDefaults) {
          const created = await storage.createCategory(d);
          parentMap[d.name] = created.id;
        }
        const subDefaults = [
          { name: "Groceries", parentId: parentMap["Food & Dining"], icon: "utensils", color: "#22c55e", userId, isDefault: true },
          { name: "Restaurants", parentId: parentMap["Food & Dining"], icon: "utensils", color: "#16a34a", userId, isDefault: true },
          { name: "Private Transport", parentId: parentMap["Transportation"], icon: "car", color: "#f59e0b", userId, isDefault: true },
          { name: "Public Transport", parentId: parentMap["Transportation"], icon: "car", color: "#d97706", userId, isDefault: true },
          { name: "Clothing", parentId: parentMap["Shopping"], icon: "shopping-bag", color: "#8b5cf6", userId, isDefault: true },
          { name: "Electronics", parentId: parentMap["Shopping"], icon: "shopping-bag", color: "#7c3aed", userId, isDefault: true },
          { name: "Pharmacy", parentId: parentMap["Health"], icon: "heart", color: "#06b6d4", userId, isDefault: true },
          { name: "Doctor", parentId: parentMap["Health"], icon: "heart", color: "#0891b2", userId, isDefault: true },
        ];
        for (const d of subDefaults) {
          await storage.createCategory(d);
        }
        cats = await storage.getCategories(userId);
      }
      res.json(cats);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.post("/api/categories", isAuthenticated, requireActiveSubscription, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = createCategorySchema.parse(req.body);

      if (parsed.parentId) {
        const parent = await storage.getCategory(parsed.parentId);
        if (!parent || parent.userId !== userId) {
          return res.status(400).json({ message: "Invalid parent category" });
        }
        if (parent.parentId) {
          return res.status(400).json({ message: "Sub-categories cannot have their own sub-categories" });
        }
      }

      const cat = await storage.createCategory({ ...parsed, userId });
      res.json(cat);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating category:", error);
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  app.patch("/api/categories/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getCategory(req.params.id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Category not found" });
      }
      const parsed = createCategorySchema.partial().parse(req.body);
      const updated = await storage.updateCategory(req.params.id, parsed);
      res.json(updated);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating category:", error);
      res.status(500).json({ message: "Failed to update category" });
    }
  });

  app.delete("/api/categories/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getCategory(req.params.id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Category not found" });
      }
      const allCats = await storage.getCategories(userId);
      const children = allCats.filter(c => c.parentId === req.params.id);
      for (const child of children) {
        await storage.deleteCategory(child.id);
      }
      await storage.deleteCategory(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting category:", error);
      res.status(500).json({ message: "Failed to delete category" });
    }
  });

  // ---- STORES ----
  app.get("/api/stores", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let storeList = await storage.getStores(userId);
      if (storeList.length === 0) {
        const defaults = [
          { name: "COOP", userId, isDefault: true },
          { name: "Migros", userId, isDefault: true },
          { name: "Lidl", userId, isDefault: true },
          { name: "Aldi", userId, isDefault: true },
          { name: "Denner", userId, isDefault: true },
          { name: "Spar", userId, isDefault: true },
          { name: "Volg", userId, isDefault: true },
          { name: "Amazon", userId, isDefault: true },
          { name: "Digitec", userId, isDefault: true },
          { name: "Galaxus", userId, isDefault: true },
          { name: "Zalando", userId, isDefault: true },
          { name: "IKEA", userId, isDefault: true },
          { name: "H&M", userId, isDefault: true },
          { name: "Apple Store", userId, isDefault: true },
          { name: "Mediamarkt", userId, isDefault: true },
          { name: "Manor", userId, isDefault: true },
          { name: "Interdiscount", userId, isDefault: true },
        ];
        for (const d of defaults) {
          await storage.createStore(d);
        }
        storeList = await storage.getStores(userId);
      }
      res.json(storeList);
    } catch (error) {
      console.error("Error fetching stores:", error);
      res.status(500).json({ message: "Failed to fetch stores" });
    }
  });

  app.post("/api/stores", isAuthenticated, requireActiveSubscription, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = createStoreSchema.parse(req.body);
      const store = await storage.createStore({ ...parsed, userId });
      res.json(store);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating store:", error);
      res.status(500).json({ message: "Failed to create store" });
    }
  });

  app.patch("/api/stores/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getStore(req.params.id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Store not found" });
      }
      const parsed = createStoreSchema.partial().parse(req.body);
      const updated = await storage.updateStore(req.params.id, parsed);
      res.json(updated);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating store:", error);
      res.status(500).json({ message: "Failed to update store" });
    }
  });

  app.delete("/api/stores/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getStore(req.params.id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Store not found" });
      }
      await storage.deleteStore(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting store:", error);
      res.status(500).json({ message: "Failed to delete store" });
    }
  });

  // ---- HOUSEHOLD MEMBERS ----
  const createMemberSchema = z.object({
    name: z.string().min(1).max(100),
    role: z.enum(["partner", "child"]),
    birthDate: z.string().nullable().optional(),
  });

  app.get("/api/household-members", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const members = await storage.getHouseholdMembers(userId);
      res.json(members);
    } catch (error) {
      console.error("Error fetching household members:", error);
      res.status(500).json({ message: "Failed to fetch household members" });
    }
  });

  app.post("/api/household-members", isAuthenticated, requireActiveSubscription, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = createMemberSchema.parse(req.body);

      const sub = await storage.getSubscription(userId);
      const accountType = sub?.accountType || "single";
      if (accountType === "single") {
        return res.status(400).json({ message: "Single accounts cannot add household members" });
      }

      const existing = await storage.getHouseholdMembers(userId);
      const partners = existing.filter(m => m.role === "partner");
      const children = existing.filter(m => m.role === "child");

      if (parsed.role === "partner" && partners.length >= 1) {
        return res.status(400).json({ message: "Maximum 1 partner allowed" });
      }
      if (parsed.role === "child") {
        if (accountType === "couple") {
          return res.status(400).json({ message: "Couple accounts cannot add children. Upgrade to Family plan." });
        }
        if (children.length >= 3) {
          return res.status(400).json({ message: "Maximum 3 children allowed" });
        }
        if (parsed.birthDate) {
          const birth = new Date(parsed.birthDate);
          const age = (Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
          if (age >= 18) {
            return res.status(400).json({ message: "Children must be under 18 years old" });
          }
        }
      }

      const member = await storage.createHouseholdMember({
        userId,
        name: parsed.name,
        role: parsed.role,
        birthDate: parsed.birthDate ? new Date(parsed.birthDate) : null,
      });
      res.json(member);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating household member:", error);
      res.status(500).json({ message: "Failed to create household member" });
    }
  });

  app.patch("/api/household-members/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getHouseholdMember(req.params.id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Member not found" });
      }
      const parsed = createMemberSchema.partial().parse(req.body);
      const data: any = { ...parsed };
      if (data.birthDate) data.birthDate = new Date(data.birthDate);

      if (parsed.role === "child" && parsed.birthDate) {
        const birth = new Date(parsed.birthDate);
        const age = (Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
        if (age >= 18) {
          return res.status(400).json({ message: "Children must be under 18 years old" });
        }
      }

      const updated = await storage.updateHouseholdMember(req.params.id, data);
      res.json(updated);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating household member:", error);
      res.status(500).json({ message: "Failed to update household member" });
    }
  });

  app.delete("/api/household-members/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getHouseholdMember(req.params.id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Member not found" });
      }
      await storage.deleteHouseholdMember(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting household member:", error);
      res.status(500).json({ message: "Failed to delete household member" });
    }
  });

  // ---- ACCOUNT TYPE ----
  app.patch("/api/subscription/account-type", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { accountType } = z.object({ accountType: z.enum(["single", "couple", "family"]) }).parse(req.body);

      let sub = await storage.getSubscription(userId);
      if (!sub) {
        return res.status(404).json({ message: "No subscription found" });
      }

      if (accountType === "single" || accountType === "couple") {
        const members = await storage.getHouseholdMembers(userId);
        const children = members.filter(m => m.role === "child");
        if (accountType === "single") {
          for (const m of members) {
            await storage.deleteHouseholdMember(m.id);
          }
        } else if (accountType === "couple") {
          for (const c of children) {
            await storage.deleteHouseholdMember(c.id);
          }
        }
      }

      sub = (await storage.updateSubscription(userId, { accountType }))!;
      res.json(sub);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating account type:", error);
      res.status(500).json({ message: "Failed to update account type" });
    }
  });

  // ---- RECEIPT SCANNING ----
  app.post("/api/receipts/scan", isAuthenticated, requireActiveSubscription, async (req: any, res) => {
    try {
      const { image } = req.body;
      if (!image) {
        return res.status(400).json({ message: "Image data (base64) is required" });
      }

      const userId = req.user.claims.sub;
      const [cats, storeList] = await Promise.all([
        storage.getCategories(userId),
        storage.getStores(userId),
      ]);

      const parentCats = cats.filter(c => !c.parentId);
      const subCats = cats.filter(c => c.parentId);
      const categoryTree = parentCats.map(p => {
        const children = subCats.filter(s => s.parentId === p.id);
        if (children.length > 0) {
          return `${p.name} (sub-categories: ${children.map(c => c.name).join(", ")})`;
        }
        return p.name;
      }).join("; ");
      const storeNames = storeList.map(s => s.name).join(", ");

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const response = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: `You analyze receipt images and extract structured data.
Available categories (with sub-categories where applicable): ${categoryTree}
Available stores: ${storeNames}

Return JSON with this exact structure:
{
  "store": "detected store name or null",
  "total": "total amount as number (the final amount paid)",
  "currency": "3-letter currency code like CHF, EUR etc",
  "date": "date in YYYY-MM-DD format or null",
  "items": [
    { "description": "item description", "amount": "amount as number (negative for discounts/rebates)", "category": "best matching category name (use sub-category if applicable)", "note": "optional note" }
  ]
}

IMPORTANT - Smart category matching:
- Classify each item by what it IS, not just by the store type.
- Food and beverages (bread, milk, cheese, fruit, vegetables, meat, drinks, snacks, coffee, wine, beer, etc.) should go under the food/dining category or its "Groceries" sub-category.
- Household/cleaning products (detergent, soap, sponges, trash bags, paper towels, cleaning spray, etc.) should go under the household category.
- Personal care (shampoo, toothpaste, deodorant, razor, etc.) should go under health or household as appropriate.
- A single receipt from a supermarket (e.g., COOP, Migros) will often contain items from MULTIPLE categories — split them correctly.
- When a sub-category exists that fits better than the parent category, use the sub-category name.
- If an item has appeared in previous transactions under a specific category, prefer that same category for consistency.

IMPORTANT - Discount/Rebate handling:
- Receipts often show discounts, rebates, or promotions. These appear with keywords like: Rabatt, Rebais, Rabais, Remise, Réduction, Discount, Aktion, Promo, %, Bon, Gutschein, Sconto, Descuento, Abzug, Vergünstigung, CUMULUS, Supercard.
- Discount items MUST have a NEGATIVE amount (e.g., -2.50).
- Even if the receipt prints the discount as a positive number (e.g., "Rabais 2.50" without a minus sign), you must return it as -2.50.
- The sum of all item amounts (including negative discounts) should equal the total.
- If the sum of items exceeds the receipt total (TOTAL, SOMME, SUMME, etc.), check for items that are discounts and make them negative.

If you can identify individual items on the receipt, list them. If not, create a single item for the total.
Match store names to the available stores list. Match categories to the available categories list (prefer sub-categories when they fit).`,
          },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: `data:image/jpeg;base64,${image}` },
              },
              { type: "text", text: "Please analyze this receipt and extract the data." },
            ],
          },
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 2048,
      });

      const content = response.choices[0]?.message?.content || "{}";
      const parsed = JSON.parse(content);

      if (parsed.date) {
        const scannedDate = new Date(parsed.date);
        const now = new Date();
        const currentYear = now.getFullYear();
        const scannedYear = scannedDate.getFullYear();
        if (scannedYear < currentYear - 1 || scannedYear > currentYear + 1) {
          const lastTwoDigits = scannedYear % 100;
          const currentLastTwo = currentYear % 100;
          if (lastTwoDigits % 10 === currentLastTwo % 10) {
            scannedDate.setFullYear(currentYear);
            parsed.date = scannedDate.toISOString().split("T")[0];
          }
        }
      }

      const matchedStore = storeList.find(
        s => s.name.toLowerCase() === (parsed.store || "").toLowerCase()
      );
      const matchedItems = (parsed.items || []).map((item: any) => {
        const itemCatName = (item.category || "").toLowerCase();
        let matchedCat = cats.find(c => c.name.toLowerCase() === itemCatName);
        if (!matchedCat) {
          matchedCat = cats.find(c => itemCatName.includes(c.name.toLowerCase()) || c.name.toLowerCase().includes(itemCatName));
        }
        return {
          ...item,
          categoryId: matchedCat?.id || null,
          categoryName: matchedCat?.name || item.category,
        };
      });

      res.json({
        store: parsed.store,
        storeId: matchedStore?.id || null,
        total: parsed.total,
        currency: parsed.currency || "CHF",
        date: parsed.date,
        items: matchedItems,
      });
    } catch (error) {
      console.error("Error scanning receipt:", error);
      res.status(500).json({ message: "Failed to scan receipt" });
    }
  });

  // ---- SUBSCRIPTION (Stripe) ----
  app.get("/api/subscription", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let sub = await storage.getSubscription(userId);
      if (!sub) {
        const trialStart = new Date();
        const trialEnd = new Date(trialStart);
        trialEnd.setDate(trialEnd.getDate() + 7);
        sub = await storage.createSubscription({
          userId,
          plan: "trial",
          status: "active",
          trialStartDate: trialStart,
          trialEndDate: trialEnd,
        });
      }

      const user = await authStorage.getUser(userId);
      if (user?.stripeCustomerId) {
        const stripeSubs = await db.execute(
          sql`SELECT * FROM stripe.subscriptions WHERE customer = ${user.stripeCustomerId} ORDER BY created DESC LIMIT 1`
        );
        const stripeSub = stripeSubs.rows[0] as any;
        if (stripeSub) {
          const plan = stripeSub.metadata?.plan || (stripeSub.items?.[0]?.price?.recurring?.interval === "year" ? "yearly" : "monthly");
          const stripeStatus = stripeSub.status;
          let appStatus = "active";
          if (stripeStatus === "canceled" || stripeStatus === "unpaid" || stripeStatus === "incomplete_expired") {
            appStatus = "expired";
          } else if (stripeStatus === "trialing") {
            appStatus = "active";
          }

          sub = (await storage.updateSubscription(userId, {
            plan: plan,
            status: appStatus,
            currentPeriodStart: stripeSub.current_period_start ? new Date(stripeSub.current_period_start * 1000) : undefined,
            currentPeriodEnd: stripeSub.current_period_end ? new Date(stripeSub.current_period_end * 1000) : undefined,
          }))!;
        }
      } else {
        if (sub.plan === "trial" && sub.trialEndDate && new Date(sub.trialEndDate) < new Date()) {
          sub = (await storage.updateSubscription(userId, { status: "expired" }))!;
        }
      }

      res.json(sub);
    } catch (error) {
      console.error("Error fetching subscription:", error);
      res.status(500).json({ message: "Failed to fetch subscription" });
    }
  });

  app.get("/api/stripe/publishable-key", isAuthenticated, async (_req: any, res) => {
    try {
      const key = await getStripePublishableKey();
      res.json({ publishableKey: key });
    } catch (error) {
      console.error("Error getting publishable key:", error);
      res.status(500).json({ message: "Failed to get Stripe key" });
    }
  });

  app.get("/api/stripe/prices", isAuthenticated, async (_req: any, res) => {
    try {
      const result = await db.execute(sql`
        SELECT
          p.id as product_id,
          p.name as product_name,
          p.metadata as product_metadata,
          pr.id as price_id,
          pr.unit_amount,
          pr.currency,
          pr.recurring
        FROM stripe.products p
        JOIN stripe.prices pr ON pr.product = p.id AND pr.active = true
        WHERE p.active = true
        ORDER BY pr.unit_amount ASC
      `);
      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching prices:", error);
      res.status(500).json({ message: "Failed to fetch prices" });
    }
  });

  app.post("/api/stripe/checkout", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { priceId } = z.object({ priceId: z.string() }).parse(req.body);

      const user = await authStorage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const stripe = await getUncachableStripeClient();

      let customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email || undefined,
          metadata: { userId },
        });
        customerId = customer.id;
        await db.update(users).set({ stripeCustomerId: customerId }).where(eq(users.id, userId));
      }

      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ["card"],
        line_items: [{ price: priceId, quantity: 1 }],
        mode: "subscription",
        success_url: `${baseUrl}/subscription?success=true`,
        cancel_url: `${baseUrl}/subscription?canceled=true`,
      });

      res.json({ url: session.url });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating checkout:", error);
      res.status(500).json({ message: "Failed to create checkout session" });
    }
  });

  app.post("/api/stripe/portal", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await authStorage.getUser(userId);
      if (!user?.stripeCustomerId) {
        return res.status(400).json({ message: "No active subscription" });
      }

      const stripe = await getUncachableStripeClient();
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const session = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: `${baseUrl}/subscription`,
      });

      res.json({ url: session.url });
    } catch (error) {
      console.error("Error creating portal:", error);
      res.status(500).json({ message: "Failed to create portal session" });
    }
  });

  // ---- REFERRAL CODES ----
  app.get("/api/referral/my-code", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let rc = await storage.getReferralCode(userId);
      if (!rc) {
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        let code = "";
        for (let i = 0; i < 8; i++) {
          code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        rc = await storage.createReferralCode(userId, code);
      }
      const referrals = await storage.getReferralsByReferrer(userId);
      res.json({ code: rc.code, referrals });
    } catch (error) {
      console.error("Error fetching referral code:", error);
      res.status(500).json({ message: "Failed to fetch referral code" });
    }
  });

  app.post("/api/referral/apply", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { code } = z.object({ code: z.string().min(1).max(12) }).parse(req.body);

      const existing = await storage.getReferralByReferred(userId);
      if (existing) {
        return res.status(400).json({ message: "You have already used a referral code" });
      }

      const rc = await storage.getReferralCodeByCode(code.toUpperCase());
      if (!rc) {
        return res.status(404).json({ message: "Invalid referral code" });
      }

      if (rc.userId === userId) {
        return res.status(400).json({ message: "You cannot use your own referral code" });
      }

      const referral = await storage.createReferral({
        referrerUserId: rc.userId,
        referredUserId: userId,
        code: rc.code,
      });

      let sub = await storage.getSubscription(userId);
      if (sub && sub.plan === "trial" && sub.status === "active") {
        const trialEnd = new Date();
        trialEnd.setDate(trialEnd.getDate() + 30);
        await storage.updateSubscription(userId, { trialEndDate: trialEnd });
      }

      res.json({ message: "Referral code applied successfully", referral });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error applying referral code:", error);
      res.status(500).json({ message: "Failed to apply referral code" });
    }
  });

  app.get("/api/referral/status", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const applied = await storage.getReferralByReferred(userId);
      res.json({ applied: applied || null });
    } catch (error) {
      console.error("Error fetching referral status:", error);
      res.status(500).json({ message: "Failed to fetch referral status" });
    }
  });

  // ---- PREFERENCES ----
  app.get("/api/preferences", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let prefs = await storage.getPreferences(userId);
      if (!prefs) {
        const detectedLang = typeof req.query.lang === "string" ? req.query.lang : "de";
        const supportedLangs = ["de", "fr", "it", "en", "es"];
        const lang = supportedLangs.includes(detectedLang) ? detectedLang : "de";
        prefs = await storage.upsertPreferences(userId, { language: lang, defaultCurrency: "CHF" });
      }
      res.json(prefs);
    } catch (error) {
      console.error("Error fetching preferences:", error);
      res.status(500).json({ message: "Failed to fetch preferences" });
    }
  });

  app.put("/api/preferences", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = preferencesSchema.parse(req.body);
      const prefs = await storage.upsertPreferences(userId, parsed);
      res.json(prefs);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error saving preferences:", error);
      res.status(500).json({ message: "Failed to save preferences" });
    }
  });

  // ---- FEEDBACK ----
  const feedbackSchema = z.object({
    type: z.enum(["feature", "feedback", "support"]),
    subject: z.string().min(1).max(200),
    message: z.string().min(1).max(2000),
    attachmentUrl: z.string().max(2_000_000).nullable().optional(),
    willingnessToPay: z.string().or(z.number()).nullable().optional().transform(val => val != null ? String(val) : null),
    deviceInfo: z.string().max(500).nullable().optional(),
  });

  app.get("/api/feedback", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const items = await storage.getFeedback(userId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching feedback:", error);
      res.status(500).json({ message: "Failed to fetch feedback" });
    }
  });

  app.post("/api/feedback", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = feedbackSchema.parse(req.body);
      const fb = await storage.createFeedback({ userId, ...parsed });
      res.json(fb);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating feedback:", error);
      res.status(500).json({ message: "Failed to submit feedback" });
    }
  });

  app.get("/api/admin/is-admin", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    res.json({ isAdmin: isAdmin(userId) });
  });

  app.get("/api/admin/feedback", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      if (!isAdmin(userId)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const allFeedback = await storage.getAllFeedback();
      const userIds = [...new Set(allFeedback.map(f => f.userId))];
      const userMap: Record<string, { firstName: string | null; lastName: string | null; email: string | null }> = {};
      for (const uid of userIds) {
        const [user] = await db.select({ firstName: users.firstName, lastName: users.lastName, email: users.email }).from(users).where(eq(users.id, uid));
        if (user) userMap[uid] = user;
      }
      const enriched = allFeedback.map(f => ({
        ...f,
        userName: userMap[f.userId] ? `${userMap[f.userId].firstName || ''} ${userMap[f.userId].lastName || ''}`.trim() || 'Unknown' : 'Unknown',
        userEmail: userMap[f.userId]?.email || null,
      }));
      res.json(enriched);
    } catch (error: any) {
      console.error("Error fetching admin feedback:", error);
      res.status(500).json({ message: "Failed to fetch feedback" });
    }
  });

  app.patch("/api/admin/feedback/:id/status", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      if (!isAdmin(userId)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const statusSchema = z.object({ status: z.enum(["new", "under_review", "in_progress", "resolved", "closed"]) });
      const parsed = statusSchema.parse(req.body);
      const { status } = parsed;
      const updated = await storage.updateFeedbackStatus(req.params.id, status);
      if (!updated) return res.status(404).json({ message: "Feedback not found" });
      res.json(updated);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid status value" });
      }
      console.error("Error updating feedback status:", error);
      res.status(500).json({ message: "Failed to update status" });
    }
  });

  app.patch("/api/admin/feedback/:id/response", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      if (!isAdmin(userId)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const responseSchema = z.object({ adminResponse: z.string().min(1).max(5000) });
      const parsed = responseSchema.parse(req.body);
      const updated = await storage.updateFeedbackResponse(req.params.id, parsed.adminResponse);
      if (!updated) return res.status(404).json({ message: "Feedback not found" });
      res.json(updated);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid response" });
      }
      console.error("Error updating feedback response:", error);
      res.status(500).json({ message: "Failed to save response" });
    }
  });

  return httpServer;
}
