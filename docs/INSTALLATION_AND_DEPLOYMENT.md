# AONIX CORE — Installation, Deployment & Security Guide

Intelligent Protection. Complete Control.

## 1. Repository Layout

- `server.ts` — Express REST API, WebSocket event gateway (`/ws`), security headers, rate limiter, and Vite integration.
- `src/db/` — PostgreSQL schema (`schema.ts`), Drizzle Kit config (`drizzle.config.ts`), lazy connection pool (`index.ts`), and multi-tenant query layer (`queries.ts`).
- `src/components/` — Public SaaS site (`PublicSite.tsx`) and 22-section Guild Management Dashboard (`DashboardApp.tsx`).
- `packages/shared/` — Subscription plans (`FREE`, `PRO`, `PREMIUM`, `ULTIMATE`), feature entitlements, module catalog, and Discord ASCII label mappings.
- `packages/security/` — Multi-signal anti-nuke/anti-raid evaluator, phishing pattern scanner, AES-256-GCM encryption helper, HMAC payment webhook verifier, and security score calculator.
- `packages/icons/` — Original geometric SVG icon library (`AonixIcons.tsx`) with zero Unicode emoji dependencies.
- `apps/bot/` — Standalone Discord.js v14 compatible event & slash command runtime.
- `infrastructure/docker/` — Production Dockerfile and Docker Compose manifest.
- `tests/` — Automated unit tests for the security engine and entitlements.

## 2. Database & Migrations

This deployment uses **PostgreSQL** managed via **Drizzle ORM** (configured for Cloud SQL Unix socket connections with structured `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, and `SQL_DB_NAME` variables).

```bash
# Push schema changes to PostgreSQL
npx drizzle-kit push --config=src/db/drizzle.config.ts --force
```

## 3. Environment Variables

Copy `.env.example` to `.env` and fill in secrets via your secret manager (never commit `.env`):

- `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`
- `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_PUBLIC_KEY`
- `AONIX_ENCRYPTION_KEY` (32+ byte secret for AES-256-GCM)
- `PAYMENT_WEBHOOK_SECRET` (HMAC-SHA256 verification key for `/api/webhooks/payment`)

## 4. Security Safeguards

- **Multi-Tenant Guild Isolation**: Every server-scoped record requires `guild_id`. Every mutation verifies caller membership on the backend.
- **Multi-Signal Containment**: Destructive actions never trigger from a single unverified event when `requireMultiSignal` is enabled.
- **No Hardcoded Secrets**: Payment webhooks return `503` if `PAYMENT_WEBHOOK_SECRET` is unset, and fail closed with `401` on invalid signatures.
- **Discord Emoji Restrictions**: Native Discord emojis are never spoofed with external SVGs; bot embeds combine dashboard-hosted visual assets with structured text label prefixes (`[SHIELD]`, `[LOCKDOWN]`, `[AUDIO]`).

## 5. Verification

```bash
npm run build
npm run lint
npx tsx tests/security-engine.test.ts
```

## 6. Troubleshooting

- **401 Unauthorized on `/api/guilds/*`**: Ensure the user is signed in with Google via Firebase Auth and that `Authorization: Bearer <idToken>` is attached.
- **403 Plan Entitlement Error**: Advanced Anti-Nuke and Anti-Raid toggles require `PREMIUM` or `ULTIMATE` on the selected guild. Switch tiers in the **Premium** tab.
- **503 on `/api/webhooks/payment`**: Set `PAYMENT_WEBHOOK_SECRET` in your environment before sending signed webhook events.
