# AtomQuest — Goal Setting & Tracking Portal

A full-stack, production-ready in-house goal setting and tracking portal built for **AtomQuest Hackathon 1.0**.

> **Live demo:** *deploy with one click — see [Deployment](#deployment) below*
> **Demo logins:** `priya@atom.co` (admin), `sarah@atom.co` (manager), `alex@atom.co` (employee) — **password for all: `password`**

---

## Architecture

![AtomQuest architecture diagram](./docs/architecture.svg)

```
   ┌───────────────────────────────────────────────────────┐
   │                  Browser (React UI)                   │
   │   Server Components + Client Components + Tailwind    │
   └──────────────────────────┬────────────────────────────┘
                              │  HTTPS (cookie session)
                              ▼
   ┌───────────────────────────────────────────────────────┐
   │              Next.js 14 App Router (Vercel)           │
   │   ┌─────────────────┐    ┌────────────────────────┐   │
   │   │ Server Actions  │    │  API Routes            │   │
   │   │ (mutations,     │    │  /api/reports/*        │   │
   │   │  business logic)│    │  (CSV downloads)       │   │
   │   └────────┬────────┘    └────────┬───────────────┘   │
   │            │                      │                   │
   │            ▼                      ▼                   │
   │   ┌──────────────────────────────────────────┐        │
   │   │  Iron-session cookie auth (httpOnly)     │        │
   │   │  Zod request validation                  │        │
   │   │  Audit logger (every mutation)           │        │
   │   │  Drizzle ORM (type-safe queries)         │        │
   │   └──────────────────────────────────────────┘        │
   └──────────────────────────┬────────────────────────────┘
                              │  postgresql://...
                              ▼
   ┌───────────────────────────────────────────────────────┐
   │          PostgreSQL (Neon serverless)                 │
   │  users · cycles · goal_sheets · goals ·               │
   │  achievements · check_ins · audit_log                 │
   └───────────────────────────────────────────────────────┘
```

**Single deployment.** Frontend, API, business logic, and database all behind one URL. Both the Vercel app and Neon Postgres run free-tier with no credit card required — total monthly cost: **₹0**.

**Why this stack:**
- **Next.js 14 App Router** — server components let us fetch data directly in pages without an API layer for reads. Server actions handle writes. Result: minimal client-side code, faster pages, smaller bundles.
- **PostgreSQL** — relational data fits naturally (users → sheets → goals → achievements). JSONB column for flexible audit details.
- **Drizzle ORM** — type-safe queries with no codegen step. Schema-as-code makes migrations trivial.
- **Iron-session** — encrypted httpOnly cookies. Simpler than NextAuth, easy to swap for **Microsoft Entra ID SSO** later (just replace the login server action with an OAuth callback).

---

## Features (Phase 1 & Phase 2 — must-haves)

| | Capability |
|---|---|
| ✅ | Three roles (Employee / Manager / Admin) with distinct UIs and route guards |
| ✅ | Goal creation with 6 thrust areas and 4 UoM types (Numeric/% min, Numeric/% max, Timeline, Zero-based) |
| ✅ | Validations: total weightage = 100%, min 10% per goal, max 8 goals — enforced **both** in client (instant feedback) and server (defense in depth) |
| ✅ | Manager L1 approval queue with inline edit, approve-and-lock, or return-for-rework with comment |
| ✅ | Goals lock after approval. Admin can unlock (audited). |
| ✅ | Shared/departmental KPIs — manager pushes to multiple direct reports; recipients can only adjust weightage |
| ✅ | Quarterly check-ins (Q1 July, Q2 Oct, Q3 Jan, Q4 Mar/Apr) with planned vs. actual |
| ✅ | Auto-computed achievement score per goal using the correct formula for each UoM type |
| ✅ | Manager check-in comments per quarter, per employee |
| ✅ | Achievement Report and Completion Report CSV exports |
| ✅ | Real-time Completion Dashboard for admin |
| ✅ | Audit Trail — every mutation logged with actor, target, action, timestamp, detail JSON |

### Score formulas
| UoM type | Formula |
|---|---|
| Numeric/% (higher is better) | `min(200, round(actual / target × 100))` |
| Numeric/% (lower is better)  | `min(200, round(target / actual × 100))` |
| Timeline | `actual_date ≤ target_date ? 100 : 50` |
| Zero-based | `actual === 0 ? 100 : 0` |

---

## Quick Start

### 1. Get a free PostgreSQL database
Go to [neon.tech](https://neon.tech) → create a project → copy the connection string.
(Or use Supabase, Railway, Render, or local Docker — any Postgres works.)

### 2. Configure environment
```bash
cp .env.example .env
```
Edit `.env`:
```
DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"
SESSION_PASSWORD="$(openssl rand -base64 32)"
```

### 3. Install and run
```bash
npm install
npm run db:push     # create tables
npm run db:seed     # seed demo users + sample goals
npm run dev         # open http://localhost:3000
```

### 4. Sign in
| Role | Email | Password |
|---|---|---|
| Admin | `priya@atom.co` | `password` |
| Manager | `sarah@atom.co` | `password` |
| Employee | `alex@atom.co` | `password` *(has sample goals)* |
| Employee | `maya@atom.co` | `password` |
| Employee | `james@atom.co` | `password` |

---

## Demo walkthrough (90 seconds for the judges)

1. **Sign in as Alex (employee).** See dashboard with 3 pre-seeded goals. Open *My Goal Sheet* — watch the weightage indicator, click **Submit for approval**.
2. **Sign out, sign in as Sarah (manager).** Approval Queue lights up. Inline-edit a target, then **Approve & lock**. Visit *Share KPI* → push a departmental goal to Maya and James.
3. **Sign back in as Alex.** Goal sheet is now locked. Open *Quarterly Check-in* → enter actuals for Q1. Scores compute live. Switch to Q2, Q3, Q4 tabs.
4. **Sign in as Sarah → Check-in Review.** Add a discussion comment.
5. **Sign in as Priya (admin).** Cycle Management (change phase), Completion Dashboard (real-time %), Reports → download CSV, Audit Trail (every action logged), Unlock Goals (override).

---

## Deployment

### Vercel + Neon (recommended, free)
1. Push this repo to GitHub.
2. Import the repo into [Vercel](https://vercel.com).
3. Add environment variables in Vercel → *Settings → Environment Variables*:
   - `DATABASE_URL` (from Neon)
   - `SESSION_PASSWORD` (run `openssl rand -base64 32`)
4. Click **Deploy**. After first deploy:
   ```bash
   # Locally (with .env pointing to the same Neon DB)
   npm run db:push
   npm run db:seed
   ```
5. Your live URL is `https://<project>.vercel.app`.

### Self-host
Any Node.js 18+ host works (Railway, Render, Fly.io, AWS, your own VPS). Run `npm run build && npm start`.

---

## Project structure

```
src/
├── app/
│   ├── (app)/                   # auth-required routes
│   │   ├── layout.tsx           # auth guard + Shell wrapper
│   │   ├── dashboard/           # employee dashboard
│   │   ├── goals/               # employee goal sheet (CRUD + submit)
│   │   ├── checkin/             # employee quarterly check-in
│   │   ├── team/                # manager team dashboard
│   │   ├── approvals/           # manager approval queue
│   │   ├── checkin-review/      # manager check-in review
│   │   ├── share/               # manager push shared KPI
│   │   └── admin/
│   │       ├── cycle/           # admin cycle phase / year
│   │       ├── completion/      # real-time dashboard
│   │       ├── reports/         # CSV download links
│   │       ├── audit/           # audit trail viewer
│   │       └── unlock/          # admin override
│   ├── api/reports/             # CSV download endpoints
│   ├── login/                   # public login page
│   ├── layout.tsx               # root layout
│   ├── page.tsx                 # root redirect
│   └── globals.css              # Tailwind + custom components
├── components/
│   ├── Shell.tsx                # app chrome: header + sidebar + logout
│   └── ui.tsx                   # shared primitives (Stat, StatusBadge, etc.)
└── lib/
    ├── db/
    │   ├── schema.ts            # Drizzle schema (single source of truth)
    │   ├── index.ts             # db client
    │   ├── migrate.ts           # migration runner
    │   └── seed.ts              # demo data seeder
    ├── auth/session.ts          # iron-session helpers + requireRole
    ├── score.ts                 # achievement scoring math
    ├── constants.ts             # UI constants
    └── audit.ts                 # audit log helper
```

### How writes work (server actions)

Every mutation in the app — create goal, submit sheet, approve, unlock, push KPI, log check-in — flows through a server action:

```
Client form ──► Server Action ──► Zod validation
                                 ──► Authorization (requireUser / requireRole)
                                 ──► Authorization (verify target is in team)
                                 ──► Drizzle DB write
                                 ──► Audit log insert
                                 ──► revalidatePath()
                                 ──► return { ok } or { error }
```

This pattern means every mutation is type-safe end-to-end, validated server-side, scoped by role, and audited. The client just calls the action — no boilerplate fetch code, no API design overhead, no client-side trust.

---

## Bonus features

✅ **Analytics dashboard chart.** The Admin Completion Dashboard now includes a Recharts bar chart that visualizes quarterly check-in completion at a glance.

### Bonus roadmap

The architecture leaves clean hooks for additional bonus points:

- **Azure AD / Entra ID SSO.** The `users` table already has an `azure_ad_id` column. Replace `src/app/login/actions.ts` with an OAuth callback using `@azure/msal-node`; everything downstream (sessions, role checks) is unchanged.
- **Email / Teams notifications.** Add an outbox table; emit a row from each server action that needs to notify. A cron job (Vercel Cron, GitHub Actions, or Inngest) flushes the outbox. Templates per event type.
- **Escalation module.** Add `last_action_at` on `goal_sheets`. A scheduled job finds sheets stuck > N days in `submitted` and enqueues escalation emails to skip-level managers.

---

## Security & data integrity

- All sessions are **encrypted httpOnly cookies** — no JWT in localStorage, no XSS exposure.
- All server actions call `requireUser()` or `requireRole()` before doing anything.
- Manager actions additionally check `target_user.managerId === actor.id` — a manager cannot approve a sheet outside their team even if they craft a request manually.
- Passwords are hashed with bcrypt (cost 10).
- All inputs validated with Zod schemas server-side.
- Database constraints enforce data integrity: unique (user, cycle), unique (goal, quarter), foreign keys with cascade deletes.
- Every mutation writes an audit log entry. The audit log is admin-only and append-only from the UI.

---

## License

Built for AtomQuest Hackathon 1.0. MIT.
