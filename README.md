# Replan Frontend

The web app for [Replan](../replan), an AI-powered adaptive goal planner:
describe a goal, get weekly milestones and daily tasks, and when you fall
behind the rest of the plan is rebuilt from where you are.

> **Status:** foundation only. Pages are added one at a time, each right after
> its backend module lands on the backend's `rebuild` branch, and each is
> tested against the real endpoint.

## Stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS 4 ·
shadcn/ui (Radix, Nova preset) · TanStack Query · next-themes · Sonner ·
Vitest + Testing Library.

## Getting started

Requires Node 22.12+ and pnpm, plus the backend running (see its README).

```bash
pnpm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL to where the API runs
pnpm dev                     # http://localhost:3001
```

The dev server runs on **3001** because the API defaults to 3000 and its CORS
allow-list defaults to `http://localhost:3001`. If something else already uses
3000 on your machine, run the API with `PORT=4000` and set
`NEXT_PUBLIC_API_URL=http://localhost:4000`.

The footer of the home page shows live API status (reachable, database
latency), which is the quickest way to confirm the two are wired together.

## Scripts

| Command                     | What it does                            |
| --------------------------- | --------------------------------------- |
| `pnpm dev`                  | Dev server with hot reload on port 3001 |
| `pnpm build` / `pnpm start` | Production build / serve it             |
| `pnpm test`                 | Unit tests (Vitest)                     |
| `pnpm lint`                 | ESLint                                  |
| `pnpm typecheck`            | `tsc --noEmit`                          |

## How it talks to the API

All client code lives in `src/lib/api/`.

- **`client.ts`**: one `fetch` wrapper for every JSON call. It adds the bearer
  token, applies a timeout (15 s by default), and turns every failure (HTTP
  error, network down, timeout, cancel) into a single `ApiError` type carrying
  the backend's stable `code`. A 401 on an authenticated call triggers the
  registered "session expired" handler.
- **`sse.ts`**: streaming for the AI onboarding chat. The browser's
  `EventSource` can only make GET requests without an `Authorization` header,
  so this POSTs with `fetch` and parses the event stream itself. Stopping
  early (for example, leaving the page) closes the connection, which tells the
  server to stop generating.
- **`errors.ts`**: `ApiError` and `errorMessage()`, which turns any error into
  text that is safe to show a user.

Data fetching uses TanStack Query: 4xx errors are never retried (the request
itself is wrong), network errors and 5xx are retried twice, and mutations are
never retried (a retried POST could create something twice).

The login token is kept in `localStorage`, which only the browser can read, so
data fetching happens in Client Components.

## Environment

| Variable              | Example                 | Notes                                                                                        |
| --------------------- | ----------------------- | -------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000` | Inlined into the browser bundle at build time; never put secrets in `NEXT_PUBLIC_` variables |

## Deploy (Vercel)

1. Vercel: **Add New > Project**, import this repo (Next.js is detected; keep
   the default build settings). Production deploys from `staging`.
2. Set `NEXT_PUBLIC_API_URL` to the API's URL, e.g.
   `https://ned-backend.onrender.com` (no trailing slash). It is inlined at
   build time, so changing it needs a redeploy.
3. In the API's environment, set `FRONTEND_URL` and `CORS_ORIGINS` to the
   Vercel URL so the browser is allowed to call it and email links point here.
4. From the API repo: `pnpm deploy:check <api-url> <vercel-url>`.

If the install step fails on the pnpm version, add
`ENABLE_EXPERIMENTAL_COREPACK=1` so Vercel uses the `packageManager` version
from `package.json`.
