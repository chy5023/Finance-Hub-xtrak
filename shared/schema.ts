import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, numeric, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const categories = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  name: text("name").notNull(),
  parentId: varchar("parent_id"),
  icon: text("icon").notNull().default("receipt"),
  color: text("color").notNull().default("#22c55e"),
  isDefault: boolean("is_default").notNull().default(false),
});

export const stores = pgTable("stores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  name: text("name").notNull(),
  defaultCategoryId: varchar("default_category_id"),
  isDefault: boolean("is_default").notNull().default(false),
});

export const householdMembers = pgTable("household_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  name: text("name").notNull(),
  role: varchar("role", { length: 20 }).notNull(),
  birthDate: timestamp("birth_date"),
});

export const expenses = pgTable("expenses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  memberId: varchar("member_id"),
  storeId: varchar("store_id"),
  categoryId: varchar("category_id"),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).notNull().default("CHF"),
  description: text("description").notNull(),
  date: timestamp("date").notNull().defaultNow(),
  notes: text("notes"),
  receiptImage: text("receipt_image"),
  isRecurring: boolean("is_recurring").notNull().default(false),
  recurrencePattern: varchar("recurrence_pattern", { length: 20 }),
  recurrenceDay: integer("recurrence_day"),
  recurrenceEndDate: timestamp("recurrence_end_date"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const expenseItems = pgTable("expense_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  expenseId: varchar("expense_id").notNull(),
  categoryId: varchar("category_id"),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }),
  note: text("note"),
});

export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  plan: varchar("plan", { length: 20 }).notNull().default("trial"),
  accountType: varchar("account_type", { length: 20 }).notNull().default("single"),
  status: varchar("status", { length: 20 }).notNull().default("active"),
  trialStartDate: timestamp("trial_start_date").notNull().defaultNow(),
  trialEndDate: timestamp("trial_end_date"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
});

export const userPreferences = pgTable("user_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  language: varchar("language", { length: 10 }).notNull().default("de"),
  defaultCurrency: varchar("default_currency", { length: 3 }).notNull().default("CHF"),
});

export const feedback = pgTable("feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  ticketNumber: varchar("ticket_number", { length: 10 }).unique(),
  type: varchar("type", { length: 20 }).notNull().default("feedback"),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  attachmentUrl: text("attachment_url"),
  status: varchar("status", { length: 20 }).notNull().default("new"),
  willingnessToPay: numeric("willingness_to_pay", { precision: 6, scale: 2 }),
  deviceInfo: text("device_info"),
  adminResponse: text("admin_response"),
  adminRespondedAt: timestamp("admin_responded_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const referralCodes = pgTable("referral_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  code: varchar("code", { length: 12 }).notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const referrals = pgTable("referrals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  referrerUserId: varchar("referrer_user_id").notNull(),
  referredUserId: varchar("referred_user_id").notNull().unique(),
  code: varchar("code", { length: 12 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  rewardGranted: boolean("reward_granted").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCategorySchema = createInsertSchema(categories).omit({ id: true });
export const insertStoreSchema = createInsertSchema(stores).omit({ id: true });
export const insertHouseholdMemberSchema = createInsertSchema(householdMembers).omit({ id: true }).extend({
  birthDate: z.string().or(z.date()).nullable().optional().transform(val => val ? (typeof val === "string" ? new Date(val) : val) : null),
});
export const insertExpenseSchema = createInsertSchema(expenses).omit({ id: true, createdAt: true }).extend({
  amount: z.string().or(z.number()).transform(val => String(val)),
  date: z.string().or(z.date()).transform(val => typeof val === "string" ? new Date(val) : val),
  receiptImage: z.string().nullable().optional(),
  isRecurring: z.boolean().optional().default(false),
  recurrencePattern: z.string().nullable().optional(),
  recurrenceDay: z.number().nullable().optional(),
  recurrenceEndDate: z.string().or(z.date()).nullable().optional().transform(val => val ? (typeof val === "string" ? new Date(val) : val) : null),
});
export const insertExpenseItemSchema = createInsertSchema(expenseItems).omit({ id: true }).extend({
  amount: z.string().or(z.number()).transform(val => String(val)),
});
export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({ id: true });
export const insertUserPreferencesSchema = createInsertSchema(userPreferences).omit({ id: true });
export const insertFeedbackSchema = createInsertSchema(feedback).omit({ id: true, ticketNumber: true, createdAt: true });

export type Category = typeof categories.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Store = typeof stores.$inferSelect;
export type InsertStore = z.infer<typeof insertStoreSchema>;
export type HouseholdMember = typeof householdMembers.$inferSelect;
export type InsertHouseholdMember = z.infer<typeof insertHouseholdMemberSchema>;
export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type ExpenseItem = typeof expenseItems.$inferSelect;
export type InsertExpenseItem = z.infer<typeof insertExpenseItemSchema>;
export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type UserPreferences = typeof userPreferences.$inferSelect;
export type InsertUserPreferences = z.infer<typeof insertUserPreferencesSchema>;
export type Feedback = typeof feedback.$inferSelect;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type ReferralCode = typeof referralCodes.$inferSelect;
export type Referral = typeof referrals.$inferSelect;
