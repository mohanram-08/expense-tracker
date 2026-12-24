# Ledgr — Personal Expense Tracker

A calm, precision-engineered personal expense tracker built with React, TypeScript, Tailwind CSS, TanStack Query, Recharts, and Supabase (PostgreSQL + RLS + Realtime).

## Key Features

- **Dual Authentication & Multi-Device Sync:** Sign in with **Email + Password**, **Magic Link**, or **Mobile OTP (SMS)** backed by Supabase Auth. Row Level Security (`auth.uid() = user_id`) isolates every user's data, and Supabase Realtime keeps open devices in sync without refreshes.
- **Zero-Friction Guest Mode:** Click **Continue as Guest** to use the complete ledger immediately using `localStorage` with the exact same schema as PostgreSQL. Signing in later automatically migrates guest transactions, categories, and budgets to the cloud (idempotently with conflict handling) and clears the local guest flag.
- **Quick-Add (`Cmd/Ctrl + K` or `+`):** Record expenses or income in seconds with amount, category, date, payment method (UPI, Card, Cash, Bank Transfer), optional note, and monthly recurring toggle.
- **Smart Filtering & Search:** Date presets (`This week`, `This month`, `Last month`, `All time`, `Custom`), category, payment method, type, and instant keyword search.
- **Budgets & Calm Analytics:** Global and per-category monthly spending limits with progress bars that shift at 75% and 95%, a 6-month Income vs. Expense cash flow bar chart, and horizontal category share bars.
- **INR-First Formatting:** Defaults to `₹` with Indian digit grouping (`1,25,000.00`), plus multi-currency switching (`USD`, `EUR`, `GBP`, `AED`, `SGD`).
- **Account Drawer & Portability:** Linked email/phone details, sign-out, CSV transaction export, and full JSON backup export.
- **Undo on Delete:** Toast notifications (`sonner`) with an **Undo** button after deleting an entry.

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Supabase (optional for Guest Mode):**
   - Create a project at [supabase.com](https://supabase.com).
   - Open **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql).
   - Copy `.env.example` to `.env` and fill in your credentials:
     ```env
     VITE_SUPABASE_URL=https://your-project-ref.supabase.co
     VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
     ```
   - *(Optional for Mobile OTP)* Enable **Phone** under **Authentication → Providers** in Supabase and connect an SMS provider (e.g., Twilio or MessageBird).

3. **Run the development server:**
   ```bash
   npm run dev
   ```

## Deploy to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Add environment variables in **Project Settings → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy — `vercel.json` is preconfigured for SPA routing.
