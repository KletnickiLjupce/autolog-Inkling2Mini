# How AutoLog was built — the story so far

AutoLog started as an empty git repo and grew into a full digital service book app. Here's the whole arc, in three phases.

## Phase 1 — The spec and the first build

**What was asked:** "Can you help me build an app?" — and then a detailed spec for **AutoLog**, a digital service book where users can add their vehicles and keep a complete maintenance and service history for each one. The spec covered nine feature areas, a suggested data model (users, vehicles, service_records, reminders, documents, fuel_logs, expenses, share_links…), and a long list of quality requirements: validated forms, optimistic UI, accessible keyboard nav, mobile-first installable PWA, seeded demo data so the UI looks complete on first run.

**What was built:** a React 18 + TypeScript + Vite app with Tailwind CSS (dark-mode-first), hand-rolled shadcn-style components, Lucide icons, Recharts, jsPDF, and a local-first architecture:

- **Garage** — vehicles with photo (compressed before upload), nickname, make/model/year, plate, VIN (17-character validation), fuel type, engine, transmission, purchase details and odometer. Archive, not delete.
- **Service history** — per-vehicle timeline grouped by year; 18 multi-type service presets (oil & filter, brake pads, A/C service…), parts (name/brand/part number/qty/unit price), labor cost, auto-calculated total, notes, attachments, DIY toggle. Logging a record auto-updates the vehicle odometer and resets matching reminders.
- **Maintenance reminders** — time, mileage, or both (whichever comes first). Smart per-type defaults (e.g. oil every 15,000 km / 12 months), OK / due soon / overdue with a progress bar, and one-off reminders (registration, insurance, vignette, inspection). Document expiry dates automatically create reminders.
- **Documents** — registration, insurance, inspection certificates, warranty, manuals, with issue/expiry dates and file attachments.
- **Fuel & expenses** — fuel-ups with liters/kWh, price per unit, full-tank flag, station; auto-calculated consumption (L/100 km) between full tanks; other expenses.
- **Dashboard & stats** — upcoming/overdue reminders, recent activity, total spent this month/year, per-vehicle stats (total cost of ownership, spending by category donut, monthly spending bar, consumption trend, mileage per month) with a date-range filter.
- **Export & sharing** — professionally formatted PDF (cover page with photo, service history table, reminders, documents, optional cost hiding for private sales), CSV export, JSON backup, CSV import, and revocable read-only share links.
- **Settings** — profile, units, currency, language, date format, theme, notifications, delete account.
- **PWA** — installable manifest + offline service worker.
- **Demo data** — one seeded vehicle (an Audi A4) with 9 service records, 5 reminders, 5 documents, 8 fuel logs, 7 expenses and 2 workshops, so the app looks complete on first run.

The key architectural decision was **local-first**: all state lives in the browser (`localStorage`), every action is instant, and nothing leaves the device. That made the app fully functional offline with zero setup — and it turned out to be the right foundation for the second phase.

## Phase 2 — Adding Supabase

**What was asked:** "Now add Supabase." — set up the integration with placeholder credentials; the user would fill in URL and key later.

**What was built:** a real cloud backend, layered on top of the local-first app:

- **Schema** — a migration with **11 tables** (`vehicles`, `workshops`, `service_records`, `service_record_items`, `attachments`, `reminders`, `documents`, `fuel_logs`, `expenses`, `odometer_readings`, `share_links`), every one with `user_id` + cascade delete, an `updated_at` trigger, indexes, and **row-level security** (`auth.uid() = user_id`) on every table — users can only ever read their own rows.
- **Auth** — email/password sign-up and sign-in, Google OAuth, and password reset via email, all through Supabase. Without credentials the app falls back to local demo auth so it still works offline.
- **Storage** — `vehicle-photos`, `attachments` and `documents` buckets with owner-folder policies; photos, attachments and document files upload to Storage when configured (public URLs stored), otherwise they stay as data URLs.
- **Data layer** — loads from Supabase on sign-in, syncs in the background (debounced ~1.5 s, with a mutex and a pending-sync flag), and never blocks the UI. Orphan rows are deleted only after a confirmed load. The Settings page shows a live **Cloud sync** status badge.
- **Public share links** — a `SECURITY DEFINER` RPC (`get_shared_vehicle`) that exposes a shared vehicle to anyone with a valid, un-revoked token — read-only, revocable, cross-device.
- **Google sign-in** — enabled via Supabase's Google provider with a redirect URL; the welcome screen shows a "Continue with Google" button only when configured.

## Phase 3 — The odometer feature

**What was asked:** "How can we update the odometer?" — and then, on confirmation, to build it.

**What was built:** the odometer previously only updated implicitly (services and fuel logs with a higher mileage). The question exposed a gap: there was no standalone way to bump the odometer. So:

- An **Update odometer** button (vehicle header + Overview tab, so it works on mobile) opens a modal with mileage (validated against mileage at purchase), date and an optional note.
- Saving updates the vehicle's odometer **and** records a reading in a new `odometer_readings` table — so the history is kept, and corrections are possible.
- The Overview tab lists the readings (date, mileage, note) with per-reading delete.
- The new table is wired through the whole stack: types, seed data (3 demo readings), AppContext actions, Supabase migration + mapping + sync, JSON export.

## Where things stand

A 34-file, ~4,900-line app with 11 cloud tables, running in two modes: local-first offline (no setup, demo data) or full Supabase-backed multi-device (auth, sync, storage, public share links). Honest limitations: email/push notifications still need a backend job (e.g. an Edge Function + cron), and in local mode PDF attachments are stored as metadata only.
