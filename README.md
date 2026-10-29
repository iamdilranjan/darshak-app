# Darshak

**AI Business Analyst SaaS** — upload your data, get instant insights, build your own dashboards and chat
with your data.

> दर्शक (Darshak) means "Viewer" or "Observer" in Hindi.

## Tech stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS + [shadcn/ui](https://ui.shadcn.com)
- [Supabase](https://supabase.com) — Auth, Postgres, Storage, Row Level Security
- DuckDB — data analysis
- LLM with tool-calling (text-to-SQL) — chat with your data

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |

## Roadmap

See [TASKS.md](TASKS.md).
