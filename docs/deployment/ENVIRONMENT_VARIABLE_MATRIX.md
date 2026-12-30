# KREVIORA — Environment Variable Matrix (Local, Render, Vercel)

| Variable | Local Dev | Render (`render.yaml`) | Vercel (`Dockerfile.vercel`) | Secret? | Notes |
|---|---|---|---|---|---|
| `APP_NAME` | `KREVIORA` | `KREVIORA` | `KREVIORA` | No | Display name |
| `APP_ENV` | `local` | `production` | `production` | No | Runtime environment |
| `APP_DEBUG` | `true` | `false` | `false` | No | Must be `false` in prod |
| `APP_KEY` | Generated locally | `generateValue: true` | Vercel Env | **Yes** | Encryption key |
| `APP_URL` | `http://127.0.0.1:8000` | `https://kreviora.onrender.com` *(live host drift: `verityweb.onrender.com`)* | Canonical Vercel domain | No | Align before launch |
| `DB_CONNECTION` | `sqlite` / `pgsql` | `pgsql` | `pgsql` | No | Supabase Postgres in prod |
| `DB_URL` | Empty / local | Render secret | Vercel Env | **Yes** | Supabase connection URI |
| `DB_SSLMODE` | `prefer` | `require` | `require` | No | TLS to Supabase |
| `SESSION_DRIVER` | `database` | `database` | `database` | No | Persistent DB sessions |
| `SESSION_ENCRYPT` | `false` | `true` | `true` | No | Encrypted cookies |
| `SESSION_SECURE_COOKIE` | `false` | `"true"` | `"true"` | No | HTTPS-only cookies |
| `CACHE_STORE` | `database` | `database` | `database` | No | ₹0 cache store |
| `QUEUE_CONNECTION` | `sync` | `sync` | `sync` | No | No paid queue worker needed yet |
| `FILESYSTEM_DISK` | `local` | `local` | `local` | No | Base64 re-hydration in `PublicSiteController` |
| `GEMINI_API_KEY` | Local `.env` | Render secret | Vercel Env | **Yes** | Server-side Gemini REST key |
| `GEMINI_MODEL` | `gemini-flash-lite-latest` | `gemini-flash-lite-latest` | `gemini-flash-lite-latest` | No | Model identifier |
| `GEMINI_TIMEOUT` | `30` | `"30"` | `"30"` | No | HTTP timeout (s) |
| `KREVIORA_SUBDOMAIN_ROUTING` | `false` | `"false"` | `"false"` | No | Path vs wildcard subdomain routing |
| `KREVIORA_CUSTOM_DOMAIN_SSL_MANAGED` | `false` | `"false"` | `"false"` | No | Custom domain proxy SSL flag |
| `KREVIORA_FREE_MONTHLY_CREDITS` *(optional)* | `50` | Optional override | Optional override | No | Dev/test Free tier monthly allowance |
| `KREVIORA_FREE_PROJECT_LIMIT` *(optional)* | `3` | Optional override | Optional override | No | Dev/test Free tier project cap |
| `KREVIORA_COST_WEBSITE_GENERATION` *(optional)* | `10` | Optional override | Optional override | No | Configurable operation cost |
| `KREVIORA_COST_SECTION_REGENERATION` *(optional)* | `2` | Optional override | Optional override | No | Configurable operation cost |
| `RAZORPAY_MODE` *(Screen 08)* | `test` | `test` | `test` | No | Live mode blocked in Screen 08 |
| `RAZORPAY_KEY_ID` *(Screen 08)* | Blank / test key | Blank / test secret | Blank / test secret | No (public key ID) | Must start with `rzp_test_` |
| `RAZORPAY_KEY_SECRET` *(Screen 08)* | Blank / test secret | Render secret | Vercel secret | **Yes** | Server-side API auth & checkout HMAC |
| `RAZORPAY_WEBHOOK_SECRET` *(Screen 08)* | Blank / webhook secret | Render secret | Vercel secret | **Yes** | Raw-body `X-Razorpay-Signature` verification |
| `RAZORPAY_PLAN_INDIVIDUAL_MONTHLY` | Blank | Optional test ID | Optional test ID | No | Razorpay Test plan ID for Pro monthly |
| `RAZORPAY_PLAN_INDIVIDUAL_ANNUAL` | Blank | Optional test ID | Optional test ID | No | Razorpay Test plan ID for Pro annual |
| `RAZORPAY_PLAN_AGENCY_MONTHLY` | Blank | Optional test ID | Optional test ID | No | Razorpay Test plan ID for Agency monthly |
| `RAZORPAY_PLAN_AGENCY_ANNUAL` | Blank | Optional test ID | Optional test ID | No | Razorpay Test plan ID for Agency annual |
| `KREVIORA_CREDIT_PACKS_ENABLED` | `false` | `false` | `false` | No | Enables Test Mode top-up packs checkout |
| `KREVIORA_BILLING_GRACE_DAYS` | `7` | `7` | `7` | No | Grace window for failed renewals |
| `KREVIORA_TOPUP_EXPIRY_MONTHS` | `12` | `12` | `12` | No | Expiry period for purchased credit lots |
| `KREVIORA_TAX_MODE` | `excluded_pending_review` | `excluded_pending_review` | `excluded_pending_review` | No | Explicit GST/tax display setting |
| `KREVIORA_TAX_RATE_BPS` | `0` | `0` | `0` | No | Basis points (`1800` = 18%) once approved |
