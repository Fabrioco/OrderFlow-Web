# AGENTS.md

The Order Flow: multi-tenant SaaS for food businesses. Next.js 15 App Router + React 19, Supabase (Postgres/Auth/Realtime), Tailwind CSS 4. Product/UI copy and domain terms are Brazilian Portuguese — keep new UI text in pt-BR.

## Commands

- `npm run dev` — Next dev with Turbopack.
- `npm run lint` — `next lint`; currently exits 0 with warnings (warnings are tolerated).
- `npx tsc --noEmit` — there is no `typecheck` script; current code passes.
- `npm run build` — requires env vars (see below). Without them it fails during "Collecting page data" with `supabaseUrl is required.` because route modules create Supabase clients at import time.
- No test framework or test command exists. Verify with lint + `tsc --noEmit` (+ build when env is configured).

## Routing / architecture

- App Router routes live under `src/app`. Dynamic params are Promises in Next 15: use `const { slug } = await params` in pages/layouts/route handlers.
- Route groups are load-bearing and do not appear in URLs: `src/app/[slug]/(cliente)/*` → `/{slug}/cardapio`, `/{slug}/meus-pedidos`; `src/app/[slug]/(lanchonete)/painel/*` → `/{slug}/painel/*`. There is no `src/app/[slug]/painel` directory.
- Main areas: landing `/`; auth `/login`, `/register`, `/forgot-password`, `/reset-password`, `/settings-profile`; owner panel `/{slug}/painel/{pedidos,cardapio,historico,pdv,configuracoes,print/*}`; platform admin `/admin`, `/admin/tenants`, `/admin/revenue`; plan upgrade `/{slug}/upgrade/*`.
- `src/middleware.ts` only matches `/:slug/painel/:path*` and `/admin/:path*`. It checks session, tenant ownership via `tenant_users`, `is_blocked` and 14-day/paid-plan expiry (redirects to `/{slug}/upgrade`), and `profiles.role === "admin"` for `/admin`. New protected panel/admin routes must fit these matchers.
- Most pages are `"use client"` and query Supabase directly. Live order queue and customer order tracking use Supabase Realtime `postgres_changes` channels (see `painel/pedidos/page.tsx`, `meus-pedidos/[id]/page.tsx`).
- Order creation is server-side: client POSTs to `/api/checkout`, which uses the service-role client and re-fetches product prices/delivery fee before inserting. Do not move price/total calculation to the client.

## Supabase and env

- Client components: `getSupabase()` (browser singleton) or `createClient()` from `src/utils/supabase/client.ts`.
- Server components/route handlers: `createServerSupabase()` from `src/utils/supabase/server.ts`.
- `createAdminSupabase()` bypasses RLS via `SUPABASE_SERVICE_ROLE_KEY`; only use in trusted server code. `/api/checkout` and `/api/plans/webhook` already do this.
- `src/utils/supabase/middleware.ts` is stale/unused and reads a different var (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`). The real middleware imports `@supabase/ssr` directly using `NEXT_PUBLIC_SUPABASE_ANON_KEY`; don't wire new code to that file.
- Public tenant data is exposed through the `tenants_public` view. The `tenants` table also holds MercadoPago tokens/keys — never expose it to customers.
- Required env (`.env*` is gitignored; no checked-in example): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_URL`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `NEXT_PUBLIC_MP_PUBLIC_KEY`, `RESEND_API_KEY`, `CONTACT_EMAIL`.
- No Supabase config/migrations/CLI setup is in the repo; schema and `src/types/supabase.ts` are maintained externally/by hand.

## Styling

- Tailwind v4 CSS-first: theme lives in `src/app/globals.css` (`@theme`, `:root`, `[data-theme="dark"]`); there is no `tailwind.config`.
- Use the semantic tokens (`bg-bg`, `text-text`, `border-border`, `surface`, `accent`, `menu-*`) instead of raw colors so light/dark and tenant theming keep working. Theme is set via `data-theme` and `ThemeProvider`.
- Icons: Phosphor is dominant in panel/customer UI; Heroicons is used in some admin/home files. `sonner` for toasts, `date-fns` for dates.
- Path alias: `@/*` → `src/*`.
- ESLint intentionally disables `@typescript-eslint/no-explicit-any`, `@next/next/no-img-element`, and `react-hooks/exhaustive-deps`.

## Known inconsistencies (verify before trusting)

- Plan definitions are duplicated and conflicting. Active gating is `src/hooks/usePlan.ts` + `PlanGate.tsx` (plans `free|essencial|pro|premium`), while `src/types/supabase.ts` and admin/checkout use `free|essencial|basico|pro`. `src/lib/plan.ts` is currently unused and uses `basico`. Prices also differ between upgrade page, `/api/plans/checkout`, and admin pages. Confirm the surface you're editing.
- The upgrade flow looks unfinished: `/api/plans/checkout` does not set `external_reference`, but `/api/plans/webhook` only activates plans when `external_reference` starts with `plan:`. The upgrade page shows Essencial at R$29.90 while the checkout route charges R$19.90.
- Order status is `cancelled` (double “l”) in types/UI; `/api/checkout` writes `canceled` on rollback. Use `cancelled`.
- Online payment for customer orders was removed. Customer orders are pay-on-delivery only (`pix`, `cash`, `card_on_delivery`; see `src/constants/payment-methods.tsx`). MercadoPago remains only for SaaS plan subscriptions.
- `README.md` is marketing prose and still claims online MercadoPago order payments/MP Connect; `STRUCTURE.md` is outdated (old paths, `/api/mp`, removed hooks). Trust `src/` over both.
- PWA service worker (`public/sw.js`) is intentionally pass-through/no-cache; per-tenant manifest is served at `/{slug}/painel/manifest.json`.
