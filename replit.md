# ExpenseTrack - Smart Expense Tracking App

## Overview
A full-stack expense tracking application with multi-language and multi-currency support, subscription model with 1-week free trial, responsive design for laptop and mobile.

## Tech Stack
- **Frontend**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: Replit Auth (OpenID Connect)
- **Routing**: wouter (client), Express (server)
- **State**: TanStack React Query

## Architecture
- `shared/schema.ts` - All data models (users, expenses, categories, subscriptions, preferences)
- `shared/models/auth.ts` - Auth-related schemas (users, sessions)
- `server/routes.ts` - All API endpoints with auth middleware
- `server/storage.ts` - Database storage layer (DatabaseStorage)
- `server/db.ts` - Drizzle database connection
- `server/replit_integrations/auth/` - Replit Auth integration
- `client/src/lib/i18n.ts` - Translation strings for 6 languages (en, es, fr, de, ja, zh)
- `client/src/lib/i18n-context.tsx` - React context for i18n
- `client/src/lib/theme-provider.tsx` - Dark/light theme support

## Key Features
- Expense CRUD with multi-currency support (12 currencies)
- Category management with color coding
- Dashboard with spending charts (pie chart by category)
- Settings for language and currency preferences
- Subscription system with 7-day free trial, monthly ($2.99) and yearly ($24.99) plans
- Multi-language: English, Spanish, French, German, Japanese, Chinese
- Dark mode support
- Responsive design

## API Endpoints
All protected by isAuthenticated middleware:
- GET/POST /api/expenses - List/Create expenses
- PATCH/DELETE /api/expenses/:id - Update/Delete expense
- GET/POST /api/categories - List/Create categories (auto-creates defaults)
- PATCH/DELETE /api/categories/:id - Update/Delete category
- GET /api/subscription - Get subscription (auto-creates trial)
- POST /api/subscription/subscribe - Subscribe to plan
- GET/PUT /api/preferences - Get/Update user preferences

## Running
- `npm run dev` starts Express + Vite on port 5000
- `npm run db:push` syncs database schema
