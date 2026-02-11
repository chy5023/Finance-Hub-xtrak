import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertExpenseSchema, insertCategorySchema } from "@shared/schema";
import { z } from "zod";

const createExpenseSchema = insertExpenseSchema.omit({ userId: true });
const updateExpenseSchema = createExpenseSchema.partial();

const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  icon: z.string().default("receipt"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#22c55e"),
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

  app.get("/api/expenses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const items = await storage.getExpenses(userId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      res.status(500).json({ message: "Failed to fetch expenses" });
    }
  });

  app.post("/api/expenses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = createExpenseSchema.parse(req.body);
      const expense = await storage.createExpense({
        ...parsed,
        userId,
        date: parsed.date ? new Date(parsed.date) : new Date(),
      });
      res.json(expense);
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
      const parsed = updateExpenseSchema.parse(req.body);
      const data: any = { ...parsed };
      if (data.date) data.date = new Date(data.date);
      const updated = await storage.updateExpense(req.params.id, data);
      res.json(updated);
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

  app.get("/api/categories", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let cats = await storage.getCategories(userId);
      if (cats.length === 0) {
        const defaults = [
          { name: "Food & Dining", icon: "utensils", color: "#22c55e", userId, isDefault: true },
          { name: "Transportation", icon: "car", color: "#3b82f6", userId, isDefault: true },
          { name: "Shopping", icon: "shopping-bag", color: "#f59e0b", userId, isDefault: true },
          { name: "Entertainment", icon: "film", color: "#8b5cf6", userId, isDefault: true },
          { name: "Bills & Utilities", icon: "zap", color: "#ef4444", userId, isDefault: true },
          { name: "Health", icon: "heart", color: "#ec4899", userId, isDefault: true },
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

  app.get("/api/preferences", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let prefs = await storage.getPreferences(userId);
      if (!prefs) {
        prefs = await storage.upsertPreferences(userId, { language: "en", defaultCurrency: "USD" });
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

  return httpServer;
}
