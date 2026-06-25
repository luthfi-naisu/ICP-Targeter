# ICP Targeter

AI-powered Go-to-Market intelligence web app for creative agencies. Built with Next.js 15, Supabase, and Vercel AI SDK.

## Features

- **Leads Management** — Kanban pipeline, companies/contacts/deals CRUD, realtime sync
- **ICP Analyzer** — Lookalike discovery via CompanyEnrich + Apollo (with mock fallback)
- **Outreach Playbook** — AI-generated personalized email sequences (Vercel AI SDK + Zod)
- **Marketing Outlook Builder** — Industry intelligence via Perplexity Sonar API

## Tech Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS + shadcn-style UI components
- Supabase (PostgreSQL + Auth + RLS + Realtime)
- Vercel AI SDK (`generateObject`)
- Resend (transactional email)

## Getting Started

### Prerequisites

- Node.js 20+
- Supabase project

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Fill in your Supabase URL and keys at minimum. Other API keys enable live integrations; without them the app uses mock data.

### 3. Run database migration

Open Supabase SQL Editor and run:

```
supabase/migrations/001_crm_schema.sql
```

### 4. Seed demo data (optional)

```bash
npm run db:seed
```

### 5. Start dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign up, and explore.

## Deploy to Vercel

1. Push to GitHub
2. Import project in Vercel
3. Add all environment variables from `.env.example`
4. Deploy

Set `CRON_SECRET` for the health check cron job defined in `vercel.json`.

## Project Structure

```
src/
├── app/
│   ├── (auth)/login/       # Authentication
│   ├── (dashboard)/        # Main app modules
│   └── api/cron/           # Cron endpoints
├── components/             # UI + module components
├── lib/
│   ├── actions/            # Server Actions
│   ├── ai/                 # AI schemas & models
│   ├── integrations/       # External API clients
│   └── supabase/           # Supabase clients
└── types/                  # TypeScript types
supabase/migrations/        # PostgreSQL schema
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Seed only | Service role for seeding |
| `ANTHROPIC_API_KEY` | No | AI outreach generation |
| `COMPANYENRICH_API_KEY` | No | Lookalike discovery |
| `APOLLO_API_KEY` | No | Contact enrichment |
| `PERPLEXITY_API_KEY` | No | Market outlook reports |
| `RESEND_API_KEY` | No | Test email sending |

## License

Private — internal agency tool.
