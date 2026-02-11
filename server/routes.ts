import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertExpenseSchema, insertCategorySchema } from "@shared/schema";
import { z } from "zod";
import OpenAI from "openai";

const createExpenseSchema = insertExpenseSchema.omit({ userId: true });
const updateExpenseSchema = createExpenseSchema.partial();

const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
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

  // ---- EXPENSES ----
  app.get("/api/expenses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const items = await storage.getExpenses(userId);
      const withItems = await Promise.all(
        items.map(async (exp) => {
          const expItems = await storage.getExpenseItems(exp.id);
          return { ...exp, items: expItems };
        })
      );
      res.json(withItems);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      res.status(500).json({ message: "Failed to fetch expenses" });
    }
  });

  app.post("/api/expenses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { items: splitItems, ...expenseData } = req.body;
      const parsed = createExpenseSchema.parse(expenseData);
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
        const defaults = [
          { name: "Food & Dining", icon: "utensils", color: "#22c55e", userId, isDefault: true },
          { name: "Household", icon: "home", color: "#3b82f6", userId, isDefault: true },
          { name: "Transportation", icon: "car", color: "#f59e0b", userId, isDefault: true },
          { name: "Shopping", icon: "shopping-bag", color: "#8b5cf6", userId, isDefault: true },
          { name: "Entertainment", icon: "film", color: "#ec4899", userId, isDefault: true },
          { name: "Bills & Utilities", icon: "zap", color: "#ef4444", userId, isDefault: true },
          { name: "Health", icon: "heart", color: "#06b6d4", userId, isDefault: true },
        ];
        for (const d of defaults) {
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

  app.post("/api/categories", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = createCategorySchema.parse(req.body);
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

  app.post("/api/stores", isAuthenticated, async (req: any, res) => {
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

  // ---- RECEIPT SCANNING ----
  app.post("/api/receipts/scan", isAuthenticated, async (req: any, res) => {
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

      const categoryNames = cats.map(c => c.name).join(", ");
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
Available categories: ${categoryNames}
Available stores: ${storeNames}

Return JSON with this exact structure:
{
  "store": "detected store name or null",
  "total": "total amount as number",
  "currency": "3-letter currency code like CHF, EUR etc",
  "date": "date in YYYY-MM-DD format or null",
  "items": [
    { "description": "item description", "amount": "amount as number", "category": "best matching category name", "note": "optional note" }
  ]
}

If you can identify individual items on the receipt, list them. If not, create a single item for the total.
Match store names to the available stores list. Match categories to the available categories list.
If the total doesn't match the sum of items, adjust accordingly.`,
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

      const matchedStore = storeList.find(
        s => s.name.toLowerCase() === (parsed.store || "").toLowerCase()
      );
      const matchedItems = (parsed.items || []).map((item: any) => {
        const matchedCat = cats.find(
          c => c.name.toLowerCase() === (item.category || "").toLowerCase()
        );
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

  // ---- SUBSCRIPTION ----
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
      if (sub.plan === "trial" && sub.trialEndDate && new Date(sub.trialEndDate) < new Date()) {
        sub = (await storage.updateSubscription(userId, { status: "expired" }))!;
      }
      res.json(sub);
    } catch (error) {
      console.error("Error fetching subscription:", error);
      res.status(500).json({ message: "Failed to fetch subscription" });
    }
  });

  app.post("/api/subscription/subscribe", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { plan } = subscribeSchema.parse(req.body);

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

      const now = new Date();
      const periodEnd = new Date(now);
      if (plan === "monthly") {
        periodEnd.setMonth(periodEnd.getMonth() + 1);
      } else {
        periodEnd.setFullYear(periodEnd.getFullYear() + 1);
      }
      const updated = await storage.updateSubscription(userId, {
        plan,
        status: "active",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
      });
      res.json(updated);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error subscribing:", error);
      res.status(500).json({ message: "Failed to subscribe" });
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

  return httpServer;
}
