# Xtrak - Smart Expense Tracking App

## Overview
A full-stack expense tracking application with receipt scanning, multi-language support (German, French, Italian, English, Spanish), multi-currency support (CHF, EUR, GBP, USD, AUD), store management, expense splitting across categories, household/family plans (single, couple, family), and subscription model with Stripe payments, 7-day free trial.

## Tech Stack
- **Frontend**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: Replit Auth (OpenID Connect)
- **AI**: OpenAI (Replit AI Integrations) for receipt scanning
- **Payments**: Stripe (via Replit Stripe connector + stripe-replit-sync)
- **Routing**: wouter (client), Express (server)
- **State**: TanStack React Query

## Architecture
- `shared/schema.ts` - All data models (users, expenses, expenseItems, categories, stores, householdMembers, subscriptions, preferences, feedback, referralCodes, referrals)
- `shared/models/auth.ts` - Auth-related schemas (users with stripeCustomerId, sessions)
- `server/routes.ts` - All API endpoints with auth middleware
- `server/storage.ts` - Database storage layer (DatabaseStorage)
- `server/db.ts` - Drizzle database connection
- `server/stripeClient.ts` - Stripe client, credentials from Replit connector API
- `server/webhookHandlers.ts` - Stripe webhook processing via stripe-replit-sync
- `server/replit_integrations/auth/` - Replit Auth integration
- `server/replit_integrations/image/client.ts` - OpenAI client for receipt scanning
- `scripts/seed-products.ts` - Script to create Stripe products/prices (run with `npx tsx scripts/seed-products.ts`)
- `client/src/lib/i18n.ts` - Translation strings for 5 languages (de, fr, it, en, es)
- `client/src/lib/i18n-context.tsx` - React context for i18n
- `client/src/lib/theme-provider.tsx` - Dark/light theme support

## Stripe Integration
- Products/prices stored in Stripe, synced to `stripe` schema via stripe-replit-sync
- Six subscription products: Single Monthly/Yearly (CHF 2.99/24.99), Couple Monthly/Yearly (CHF 4.49/39.99), Family Monthly/Yearly (CHF 5.99/49.99), all with 7-day free trial
- Webhook route registered BEFORE express.json() in server/index.ts
- Users table has `stripe_customer_id` column for linking to Stripe customers
- Subscription status derived from Stripe subscriptions, cached in local `subscriptions` table
- Stripe Checkout for payment, Stripe Customer Portal for subscription management
- stripe-replit-sync manages webhook setup, schema migrations, and data backfill automatically

## Key Features
- Expense CRUD with multi-currency support (CHF, EUR, GBP, USD, AUD)
- Expense splitting: split single receipts into multiple line items across different categories
- Receipt scanning: upload receipt photo, AI detects store and auto-categorizes items by type (food/drink vs household vs personal care etc.), supports sub-categories, optional receipt image saving for tax/warranty purposes
- Store management: pre-populated Swiss/European stores + online retailers (COOP, Migros, Lidl, Aldi, Denner, Spar, Volg, Amazon, Digitec, Galaxus, Zalando, IKEA, H&M, Apple Store, Mediamarkt, Manor, Interdiscount)
- Category management with color coding, translated default category names, and sub-categories (one level deep)
- Default categories: Food & Dining (Groceries, Restaurants), Household, Transportation (Private, Public), Shopping (Clothing, Electronics), Entertainment, Energy & Telecom, Health (Pharmacy, Doctor)
- Sub-categories: categories can have one level of sub-categories; expenses with sub-categories roll up to parent in dashboard charts; renaming categories preserves historical data (linked by ID)
- Dashboard with spending charts (pie chart by parent category, sub-categories aggregated)
- Settings for language and currency preferences
- Household/family plans: Single (1 person), Couple (2 adults), Family (2 adults + up to 3 children under 18)
- Subscription system with Stripe: 7-day free trial, tiered pricing (Single CHF 2.99/24.99, Couple CHF 4.49/39.99, Family CHF 5.99/49.99)
- Multi-language: German (default), French, Italian, English, Spanish
- Browser language auto-detection on first visit (falls back to German)
- QR code sharing: generate/download QR code to share the app link for mobile access
- Default currency: CHF
- Referral program: unique referral code per user, new users enter code for 30-day extended trial (instead of 7), referrer earns credit when referred user stays subscribed 3+ months
- Feedback & Support system: ticket numbering (FR####/FB####/SP####), image attachments with compression, status workflow (New → Under Review → In Progress → Resolved → Closed), admin reply feature (in-app responses visible to users), device info capture
- Dark mode support (default for new users, toggleable in Settings)
- Responsive design

## API Endpoints
All protected by isAuthenticated middleware:
- GET/POST /api/expenses - List/Create expenses (supports split items in body)
- PATCH/DELETE /api/expenses/:id - Update/Delete expense
- GET/POST /api/categories - List/Create categories (auto-creates defaults)
- PATCH/DELETE /api/categories/:id - Update/Delete category
- GET/POST /api/stores - List/Create stores (auto-creates default Swiss/European stores)
- PATCH/DELETE /api/stores/:id - Update/Delete store
- POST /api/receipts/scan - Scan receipt image (base64) with AI, returns store/items/categories
- GET/POST/PATCH/DELETE /api/household-members - CRUD for household members (partner, children)
- PATCH /api/subscription/account-type - Update account type (single/couple/family)
- GET /api/subscription - Get subscription (auto-creates trial, syncs with Stripe)
- GET /api/stripe/prices - Get available Stripe prices from synced database
- GET /api/stripe/publishable-key - Get Stripe publishable key for frontend
- POST /api/stripe/checkout - Create Stripe Checkout session, returns URL
- POST /api/stripe/portal - Create Stripe Customer Portal session, returns URL
- POST /api/stripe/webhook - Stripe webhook endpoint (raw body, before express.json)
- GET/PUT /api/preferences - Get/Update user preferences
- GET/POST /api/feedback - List/Submit user feedback (feature requests, feedback, support)
- GET /api/admin/is-admin - Check if current user is admin
- GET /api/admin/feedback - Get all feedback from all users (admin only)
- PATCH /api/admin/feedback/:id/status - Update feedback status (admin only)
- PATCH /api/admin/feedback/:id/response - Add/update admin reply to feedback (admin only)
- GET /api/referral/my-code - Get/generate user's referral code and list of referrals
- POST /api/referral/apply - Apply a referral code (extends trial to 30 days)
- GET /api/referral/status - Check if user has already applied a referral code

## Pages
- `/` - Dashboard with stats and charts
- `/expenses` - Expense list with add/edit/delete, receipt scanning, expense splitting
- `/categories` - Category management
- `/stores` - Store management
- `/settings` - Language, currency preferences, and household member management
- `/subscription` - Subscription plans with Stripe Checkout
- `/share` - QR code sharing page for mobile access, referral code display and sharing
- `/feedback` - Feedback, feature requests, and support messages
- `/help` - Help page with app navigation guide and feature descriptions
- `/faq` - FAQ page with subscription, billing, auto-renewal, and cancellation policies
- `/admin/feedback` - Admin view of all user feedback with status management (admin only)

## Running
- `npm run dev` starts Express + Vite on port 5000
- `npm run db:push` syncs database schema
- `npx tsx scripts/seed-products.ts` creates Stripe products/prices (idempotent)
