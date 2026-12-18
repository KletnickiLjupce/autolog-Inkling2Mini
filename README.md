# AutoLog — Digital Service Book

A mobile-first web app to replace the paper service book in the glovebox. Log every service, repair and expense, get reminded when maintenance is due, and export a clean service history (e.g. when selling the car).

## What's in the box

- **Garage** — vehicles with photo, nickname, make/model/year, plate, VIN (17-char validation), fuel type, transmission, engine, purchase details and odometer. Archive (not delete) when a car is sold.
- **Service book** — per-vehicle timeline grouped by year. Add/edit records with multiple service types, parts (name, brand, part number, qty, unit price), labor cost, auto-calculated total, notes, attachments, and a DIY toggle. Updating a record's mileage auto-updates the vehicle odometer.
- **Maintenance reminders** — time, mileage, or both (whichever comes first). Smart per-type defaults (e.g. oil change every 15,000 km / 12 months), auto-reset when a matching service is logged, OK / due soon / overdue status with progress bar, and one-off reminders (registration, insurance, vignette, inspection). Document expiry dates automatically create reminders.
- **Documents** — registration, insurance, inspection certificates, warranty, manuals, with issue/expiry dates and file attachments.
- **Fuel & expenses** — fuel-ups with liters/kWh, price per unit, full-tank flag, station; auto-calculated consumption (L/100 km) between full tanks; other expenses (insurance, tax, tolls, fines, …).
- **Stats** — total cost of ownership, spending by category (donut), monthly spending (bar), consumption trend (line), mileage per month, cost per km, all filterable by date range.
- **Export** — professionally formatted PDF (cover page with photo + details, service history table, reminders, documents, optional cost hiding for private sales), CSV export, JSON backup, CSV import, and revocable read-only public share links.
- **Settings** — profile, units (km/mi), currency (EUR/USD/GBP/MKD/CHF/JPY/CAD/AUD), date format, theme (dark by default), data management, delete account.
- **PWA** — installable, offline shell, dark-mode-first design.

## Tech stack

React 18 + TypeScript · Vite · Tailwind CSS · shadcn-style components (hand-rolled) · Lucide icons · Recharts · jsPDF · date-fns · react-router-dom · **Supabase** (auth, Postgres with RLS, Storage)

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
```

On first run you'll see the welcome screen — choose **Explore demo** to load a demo vehicle with a full history, or **Create account** to start fresh (units → currency → date format onboarding → add your first vehicle).

Other commands:

```bash
npm run build    # production build → dist/
npm run preview  # serve the production build
```

## Supabase setup (optional — the app works without it)

The app is **local-first**: it runs fully in the browser with `localStorage` persistence. Adding Supabase turns it into a real multi-device app — cloud auth, cloud data with row-level security, and cloud file storage.

### 1. Create the project

1. Create a new project at [supabase.com](https://supabase.com) (free tier is fine).
2. Copy the **Project URL** and **anon public key** from *Settings → API*.

### 2. Run the migration

Apply the schema (tables, indexes, RLS policies, storage buckets, and the public share-link RPC). Either:

- **Option A — SQL editor:** open *SQL Editor* in the Supabase dashboard, paste the contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql), and run it; or
- **Option B — Supabase CLI:** `supabase db push` (after `supabase login` + `supabase link --project-ref <ref>`).

This creates:

| Area | What it does |
| --- | --- |
| `vehicles`, `workshops`, `service_records`, `service_record_items`, `attachments`, `reminders`, `documents`, `fuel_logs`, `expenses`, `share_links` | All app data tables, with `user_id uuid references auth.users(id) on delete cascade` |
| Row-level security | `auth.uid() = user_id` on every table — users can only read/write their own rows |
| Storage buckets | `vehicle-photos`, `attachments`, `documents` — public buckets with owner-folder policies (`{user_id}/...`) |
| `get_shared_vehicle(token)` | `SECURITY DEFINER` RPC so **anyone with a valid, un-revoked share token** can read a shared vehicle (no login required) |
| `set_updated_at()` trigger | Keeps `service_records.updated_at` current |

### 3. Configure the app

```bash
cp .env.example .env
```

Fill in `.env`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
# Optional — where OAuth / reset links should return (defaults to the current origin)
# VITE_AUTH_REDIRECT_URL=http://localhost:5173/
```

Restart `npm run dev`. The app detects the credentials and switches to Supabase mode:

- **Auth** — email/password sign-up/sign-in, Google OAuth (if enabled), and password reset via email.
- **Data** — loaded from Supabase on sign-in and synced in the background (debounced ~1.5 s). Local-first UI: every change is instant, sync is best-effort and never blocks the UI. The Settings page shows a live **Cloud sync** status badge.
- **Files** — vehicle photos, attachments and document files are uploaded to Supabase Storage (the public URL is stored, so they work across devices). Without Supabase, files stay as data URLs (local demo mode).
- **Share links** — `/shared/:token` works for anyone with the link, on any device, via the `get_shared_vehicle` RPC. Revoking a link instantly makes it unreadable.

### 4. Enable Google sign-in (optional)

1. In Supabase: *Authentication → Providers → Google* — enable it and add your OAuth client ID/secret from Google Cloud Console.
2. In Google Cloud Console, add `https://your-project.supabase.co/auth/v1/callback` as an authorized redirect URI.
3. In Supabase: *Authentication → URL Configuration* — add your app origin (e.g. `http://localhost:5173` and your production URL) to the allowed redirect URLs.
4. Reload the app — the **Continue with Google** button appears on the welcome screen.

### 5. Deploy

```bash
npm run build   # → dist/
```

Host `dist/` anywhere static (Vercel, Netlify, Cloudflare Pages, …). Set the same `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` in the host's environment (or bake them into the build). Remember to add the production origin to Supabase's allowed redirect URLs.

## Demo data

The app ships with one seeded demo vehicle (an Audi A4 with 9 service records, 5 reminders, 5 documents, 8 fuel logs and 7 expenses) so every screen looks complete on first run. Use **Explore demo** on the welcome screen — it loads the demo into the browser and **never syncs to Supabase** (it's local-only). Use **Settings → Data → Re-seed** to restore it (local mode only).

## Architecture

```
src/
  types.ts              Data model + service-type registry + smart defaults
  data/seed.ts          Demo vehicle + sample history
  store/AppContext.tsx  Global state: localStorage persistence + Supabase load/sync
  lib/
    supabase.ts         Client + isSupabaseConfigured flag
    supabaseData.ts     Row ↔ app mapping, loadFromSupabase, syncToSupabase, fetchSharedVehicle
    auth.ts             Supabase auth (email/password, Google OAuth, reset) + local demo fallback
    storage.ts          Storage uploads (photos / attachments / documents)
    images.ts           Image compression + upload helpers
    reminders.ts        Due/overdue/due-soon math
    format.ts           Currency / mileage / date formatting
    utils.ts            uid, VIN validation, cn()
  export/               PDF (jsPDF) + CSV/JSON export/import
  components/
    ui.tsx              Design system: Button, Card, Input, Modal, Badge, Progress, …
    Layout.tsx          Sidebar (desktop) + bottom tab nav (mobile)
    ServiceFormModal.tsx  Add/edit service record (types, parts, costs, DIY, files)
    modals.tsx          Reminder / Document / Fuel / Expense / Workshop forms
    vehicleTabs/        Overview / Services / Reminders / Documents / Fuel / Stats / Export
  pages/                Welcome, Onboarding, Dashboard, Garage, VehicleDetail, VehicleForm, Settings, SharedView
supabase/
  migrations/0001_init.sql  Schema + RLS + storage buckets + share RPC
```

### Key design decisions

- **Local-first with background sync**: all state lives in the browser (`localStorage`, key `autolog:v1`) and every action is instant. When Supabase is configured, data is loaded on sign-in and synced to the cloud in the background (debounced). Sync failures never block the UI — the Settings page shows the status.
- **Row-level security**: every table has `auth.uid() = user_id` policies; the public share RPC is `SECURITY DEFINER` but only ever exposes data for a valid, un-revoked token.
- **Reminders** are computed from `lastDate + intervalMonths` and `lastMileage + intervalKm`; status is `overdue` if either is exceeded, `due-soon` within lead time, else `ok`. Logging a matching service resets the reminder from that record's date/mileage.
- **Vehicle odometer** auto-updates from the highest mileage across service records and fuel logs.
- **Document expiry** automatically creates/updates one-off reminders; deleting the document removes its reminder.
- **PDF export** renders a styled A4 document with jsPDF + jspdf-autotable (cover page → stats → service history → reminders → documents). Remote photos are fetched and embedded as data URLs.
- **Share links** are public, read-only, revocable — backed by the `get_shared_vehicle` RPC when Supabase is configured (otherwise local-only).

## Notes & limitations

- **Authentication**: real Supabase auth when configured (email/password + Google OAuth). Without credentials, a local demo auth (credentials in `localStorage`, SHA-256 hashed) keeps the app usable offline.
- **Email/push notifications** are not sent (no backend job). In-app status badges and the dashboard cover the need; for email alerts, add a Supabase Edge Function + cron that checks reminders and sends email.
- **Attachments**: images are compressed (JPEG, ≤1200 px) and stored in Supabase Storage when configured (public URLs). PDFs are uploaded as real files when Supabase is configured; in local demo mode they're stored as metadata only.
- **PWA**: installable via the manifest; service worker caches the app shell.

## Accessibility & performance

- Keyboard-navigable, labelled inputs, visible focus rings, large tap targets, mobile-first layout with a bottom tab bar.
- Dark mode by default (light available in Settings). WCAG-AA contrast via CSS variables.
- Skeleton loaders, toast notifications, confirmation dialogs for destructive actions, optimistic UI updates.
