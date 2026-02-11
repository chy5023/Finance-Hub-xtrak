# ExpenseTrack - Smart Expense Tracking App

## Overview
A full-stack expense tracking application with receipt scanning, multi-language support (German, French, Italian, English, Spanish), multi-currency support (CHF, EUR, GBP, USD, AUD), store management, expense splitting across categories, and subscription model with 7-day free trial.

## Tech Stack
- **Frontend**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: Replit Auth (OpenID Connect)
- **AI**: OpenAI (Replit AI Integrations) for receipt scanning
- **Routing**: wouter (client), Express (server)
- **State**: TanStack React Query

## Architecture
- `shared/schema.ts` - All data models (users, expenses, expenseItems, categories, stores, subscriptions, preferences, feedback)
- `shared/models/auth.ts` - Auth-related schemas (users, sessions)
- `server/routes.ts` - All API endpoints with auth middleware
- `server/storage.ts` - Database storage layer (DatabaseStorage)
- `server/db.ts` - Drizzle database connection
- `server/replit_integrations/auth/` - Replit Auth integration
- `server/replit_integrations/image/client.ts` - OpenAI client for receipt scanning
- `client/src/lib/i18n.ts` - Translation strings for 5 languages (de, fr, it, en, es)
- `client/src/lib/i18n-context.tsx` - React context for i18n
- `client/src/lib/theme-provider.tsx` - Dark/light theme support

## Key Features
- Expense CRUD with multi-currency support (CHF, EUR, GBP, USD, AUD)
- Expense splitting: split single receipts into multiple line items across different categories
- Receipt scanning: upload receipt photo, AI detects store and suggests category splits
- Store management: pre-populated Swiss/European stores (COOP, Migros, Lidl, Aldi, Denner, Spar, Volg)
- Category management with color coding
- Dashboard with spending charts (pie chart by category)
- Settings for language and currency preferences
- Subscription system with 7-day free trial, monthly (CHF 2.99) and yearly (CHF 24.99) plans
- Multi-language: German (default), French, Italian, English, Spanish
- Browser language auto-detection on first visit (falls back to German)
- QR code sharing: generate/download QR code to share the app link for mobile access
- Default currency: CHF
- Dark mode support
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
- GET /api/subscription - Get subscription (auto-creates trial)
- POST /api/subscription/subscribe - Subscribe to plan
- GET/PUT /api/preferences - Get/Update user preferences
- GET/POST /api/feedback - List/Submit user feedback (feature requests, feedback, support)

## Pages
- `/` - Dashboard with stats and charts
- `/expenses` - Expense list with add/edit/delete, receipt scanning, expense splitting
- `/categories` - Category management
- `/stores` - Store management
- `/settings` - Language and currency preferences
- `/subscription` - Subscription plans
- `/share` - QR code sharing page for mobile access
- `/feedback` - Feedback, feature requests, and support messages

## Running
- `npm run dev` starts Express + Vite on port 5000
- `npm run db:push` syncs database schema
