import {
  type Category, type InsertCategory,
  type Store, type InsertStore,
  type HouseholdMember, type InsertHouseholdMember,
  type Expense, type InsertExpense,
  type ExpenseItem, type InsertExpenseItem,
  type Subscription, type InsertSubscription,
  type UserPreferences, type InsertUserPreferences,
  type Feedback, type InsertFeedback,
  type ReferralCode, type Referral,
  categories, stores, householdMembers, expenses, expenseItems, subscriptions, userPreferences, feedback,
  referralCodes, referrals,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, count, sql } from "drizzle-orm";

export interface IStorage {
  getCategories(userId: string): Promise<Category[]>;
  getCategory(id: string): Promise<Category | undefined>;
  createCategory(data: InsertCategory): Promise<Category>;
  updateCategory(id: string, data: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: string): Promise<void>;

  getStores(userId: string): Promise<Store[]>;
  getStore(id: string): Promise<Store | undefined>;
  createStore(data: InsertStore): Promise<Store>;
  updateStore(id: string, data: Partial<InsertStore>): Promise<Store | undefined>;
  deleteStore(id: string): Promise<void>;

  getHouseholdMembers(userId: string): Promise<HouseholdMember[]>;
  getHouseholdMember(id: string): Promise<HouseholdMember | undefined>;
  createHouseholdMember(data: InsertHouseholdMember): Promise<HouseholdMember>;
  updateHouseholdMember(id: string, data: Partial<InsertHouseholdMember>): Promise<HouseholdMember | undefined>;
  deleteHouseholdMember(id: string): Promise<void>;

  getExpenses(userId: string): Promise<Expense[]>;
  getExpense(id: string): Promise<Expense | undefined>;
  createExpense(data: InsertExpense): Promise<Expense>;
  updateExpense(id: string, data: Partial<InsertExpense>): Promise<Expense | undefined>;
  deleteExpense(id: string): Promise<void>;

  getExpenseItems(expenseId: string): Promise<ExpenseItem[]>;
  createExpenseItem(data: InsertExpenseItem): Promise<ExpenseItem>;
  deleteExpenseItems(expenseId: string): Promise<void>;

  getSubscription(userId: string): Promise<Subscription | undefined>;
  createSubscription(data: InsertSubscription): Promise<Subscription>;
  updateSubscription(userId: string, data: Partial<InsertSubscription>): Promise<Subscription | undefined>;

  getPreferences(userId: string): Promise<UserPreferences | undefined>;
  upsertPreferences(userId: string, data: { language: string; defaultCurrency: string }): Promise<UserPreferences>;

  getFeedback(userId: string): Promise<Feedback[]>;
  getAllFeedback(): Promise<Feedback[]>;
  updateFeedbackStatus(id: string, status: string): Promise<Feedback | undefined>;
  updateFeedbackResponse(id: string, adminResponse: string): Promise<Feedback | undefined>;
  createFeedback(data: InsertFeedback): Promise<Feedback>;

  getReferralCode(userId: string): Promise<ReferralCode | undefined>;
  getReferralCodeByCode(code: string): Promise<ReferralCode | undefined>;
  createReferralCode(userId: string, code: string): Promise<ReferralCode>;
  getReferralsByReferrer(userId: string): Promise<Referral[]>;
  getReferralByReferred(userId: string): Promise<Referral | undefined>;
  createReferral(data: { referrerUserId: string; referredUserId: string; code: string }): Promise<Referral>;
  updateReferral(id: string, data: Partial<{ status: string; rewardGranted: boolean }>): Promise<Referral | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getCategories(userId: string): Promise<Category[]> {
    return db.select().from(categories).where(eq(categories.userId, userId));
  }

  async getCategory(id: string): Promise<Category | undefined> {
    const [cat] = await db.select().from(categories).where(eq(categories.id, id));
    return cat;
  }

  async createCategory(data: InsertCategory): Promise<Category> {
    const [cat] = await db.insert(categories).values(data).returning();
    return cat;
  }

  async updateCategory(id: string, data: Partial<InsertCategory>): Promise<Category | undefined> {
    const [cat] = await db.update(categories).set(data).where(eq(categories.id, id)).returning();
    return cat;
  }

  async deleteCategory(id: string): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  async getStores(userId: string): Promise<Store[]> {
    return db.select().from(stores).where(eq(stores.userId, userId));
  }

  async getStore(id: string): Promise<Store | undefined> {
    const [store] = await db.select().from(stores).where(eq(stores.id, id));
    return store;
  }

  async createStore(data: InsertStore): Promise<Store> {
    const [store] = await db.insert(stores).values(data).returning();
    return store;
  }

  async updateStore(id: string, data: Partial<InsertStore>): Promise<Store | undefined> {
    const [store] = await db.update(stores).set(data).where(eq(stores.id, id)).returning();
    return store;
  }

  async deleteStore(id: string): Promise<void> {
    await db.delete(stores).where(eq(stores.id, id));
  }

  async getHouseholdMembers(userId: string): Promise<HouseholdMember[]> {
    return db.select().from(householdMembers).where(eq(householdMembers.userId, userId));
  }

  async getHouseholdMember(id: string): Promise<HouseholdMember | undefined> {
    const [member] = await db.select().from(householdMembers).where(eq(householdMembers.id, id));
    return member;
  }

  async createHouseholdMember(data: InsertHouseholdMember): Promise<HouseholdMember> {
    const [member] = await db.insert(householdMembers).values(data).returning();
    return member;
  }

  async updateHouseholdMember(id: string, data: Partial<InsertHouseholdMember>): Promise<HouseholdMember | undefined> {
    const [member] = await db.update(householdMembers).set(data).where(eq(householdMembers.id, id)).returning();
    return member;
  }

  async deleteHouseholdMember(id: string): Promise<void> {
    await db.delete(householdMembers).where(eq(householdMembers.id, id));
  }

  async getExpenses(userId: string): Promise<Expense[]> {
    return db.select().from(expenses).where(eq(expenses.userId, userId)).orderBy(desc(expenses.date), desc(expenses.createdAt));
  }

  async getExpense(id: string): Promise<Expense | undefined> {
    const [exp] = await db.select().from(expenses).where(eq(expenses.id, id));
    return exp;
  }

  async createExpense(data: InsertExpense): Promise<Expense> {
    const [exp] = await db.insert(expenses).values(data).returning();
    return exp;
  }

  async updateExpense(id: string, data: Partial<InsertExpense>): Promise<Expense | undefined> {
    const [exp] = await db.update(expenses).set(data).where(eq(expenses.id, id)).returning();
    return exp;
  }

  async deleteExpense(id: string): Promise<void> {
    await db.delete(expenseItems).where(eq(expenseItems.expenseId, id));
    await db.delete(expenses).where(eq(expenses.id, id));
  }

  async getExpenseItems(expenseId: string): Promise<ExpenseItem[]> {
    return db.select().from(expenseItems).where(eq(expenseItems.expenseId, expenseId));
  }

  async createExpenseItem(data: InsertExpenseItem): Promise<ExpenseItem> {
    const [item] = await db.insert(expenseItems).values(data).returning();
    return item;
  }

  async deleteExpenseItems(expenseId: string): Promise<void> {
    await db.delete(expenseItems).where(eq(expenseItems.expenseId, expenseId));
  }

  async getSubscription(userId: string): Promise<Subscription | undefined> {
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
    return sub;
  }

  async createSubscription(data: InsertSubscription): Promise<Subscription> {
    const [sub] = await db.insert(subscriptions).values(data).returning();
    return sub;
  }

  async updateSubscription(userId: string, data: Partial<InsertSubscription>): Promise<Subscription | undefined> {
    const [sub] = await db.update(subscriptions).set(data).where(eq(subscriptions.userId, userId)).returning();
    return sub;
  }

  async getPreferences(userId: string): Promise<UserPreferences | undefined> {
    const [pref] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId));
    return pref;
  }

  async upsertPreferences(userId: string, data: { language: string; defaultCurrency: string }): Promise<UserPreferences> {
    const [pref] = await db
      .insert(userPreferences)
      .values({ userId, ...data })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: data,
      })
      .returning();
    return pref;
  }

  async getFeedback(userId: string): Promise<Feedback[]> {
    return db.select().from(feedback).where(eq(feedback.userId, userId)).orderBy(desc(feedback.createdAt));
  }

  async getAllFeedback(): Promise<Feedback[]> {
    return db.select().from(feedback).orderBy(desc(feedback.createdAt));
  }

  async updateFeedbackStatus(id: string, status: string): Promise<Feedback | undefined> {
    const [fb] = await db.update(feedback).set({ status }).where(eq(feedback.id, id)).returning();
    return fb;
  }

  async updateFeedbackResponse(id: string, adminResponse: string): Promise<Feedback | undefined> {
    const [fb] = await db.update(feedback).set({ adminResponse, adminRespondedAt: new Date() }).where(eq(feedback.id, id)).returning();
    return fb;
  }

  async createFeedback(data: InsertFeedback): Promise<Feedback> {
    const prefix = data.type === "feature" ? "FR" : data.type === "support" ? "SP" : "FB";
    const result = await db.select({ maxNum: sql<string>`MAX(ticket_number)` })
      .from(feedback)
      .where(sql`ticket_number LIKE ${prefix + '%'}`);
    const maxNum = result[0]?.maxNum;
    let nextNum = 1;
    if (maxNum) {
      const numPart = parseInt(maxNum.slice(2), 10);
      if (!isNaN(numPart)) nextNum = numPart + 1;
    }
    const ticketNumber = `${prefix}${String(nextNum).padStart(4, "0")}`;
    const [fb] = await db.insert(feedback).values({ ...data, ticketNumber }).returning();
    return fb;
  }

  async getReferralCode(userId: string): Promise<ReferralCode | undefined> {
    const [rc] = await db.select().from(referralCodes).where(eq(referralCodes.userId, userId));
    return rc;
  }

  async getReferralCodeByCode(code: string): Promise<ReferralCode | undefined> {
    const [rc] = await db.select().from(referralCodes).where(eq(referralCodes.code, code));
    return rc;
  }

  async createReferralCode(userId: string, code: string): Promise<ReferralCode> {
    const [rc] = await db.insert(referralCodes).values({ userId, code }).returning();
    return rc;
  }

  async getReferralsByReferrer(userId: string): Promise<Referral[]> {
    return db.select().from(referrals).where(eq(referrals.referrerUserId, userId)).orderBy(desc(referrals.createdAt));
  }

  async getReferralByReferred(userId: string): Promise<Referral | undefined> {
    const [ref] = await db.select().from(referrals).where(eq(referrals.referredUserId, userId));
    return ref;
  }

  async createReferral(data: { referrerUserId: string; referredUserId: string; code: string }): Promise<Referral> {
    const [ref] = await db.insert(referrals).values(data).returning();
    return ref;
  }

  async updateReferral(id: string, data: Partial<{ status: string; rewardGranted: boolean }>): Promise<Referral | undefined> {
    const [ref] = await db.update(referrals).set(data).where(eq(referrals.id, id)).returning();
    return ref;
  }
}

export const storage = new DatabaseStorage();
