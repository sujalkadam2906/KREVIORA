# KREVIORA — Screen 08: Commercial Billing & Razorpay Integration Architecture

**Status:** Implemented — **not yet fully tested** (comprehensive QA deferred to the next milestone)  
**Payment Mode:** Razorpay **Test Mode ONLY** (`allow_live_mode = false` in `config/razorpay.php`)  
**Tax Treatment:** Explicit & configurable (`excluded_pending_review` by default — GST invoices are NOT claimed or issued yet)

---

## 1. Proposed India Launch Plan Catalogue (`config/credits.php`)

| Plan | Monthly | Annual (10× monthly, charged upfront) | Included Credits / mo | Projects | Published Sites | Custom Domains | Seats (incl. owner) | Top-Up Eligible |
|---|---|---|---|---|---|---|---|---|
| **Free Starter** | ₹0 | ₹0 | 50 | 3 | 1 | 1 | 1 | No |
| **Individual Pro** | ₹799 *(proposed)* | ₹7,990 *(~₹666/mo equiv.)* | 500 | 10 | 3 | 3 | 1 | Yes (when enabled) |
| **Agency Workspace** | ₹2,499 *(proposed)* | ₹24,990 *(~₹2,083/mo equiv.)* | 2,000 | 30 | 10 | 10 | 5 | Yes (when enabled) |

> **Important:** Prices and allocations are configurable hypotheses informed by competitor benchmarks (Hostinger India, Wix, Framer, Durable) and Razorpay's published standard domestic fee structure (2% + GST). Confirm merchant terms and unit economics before live commercial launch.

---

## 2. Dual-Bucket Credit Policy

1. **Included Monthly Credits** (`credit_accounts.available_credits`):
   - Reset lazily and idempotently on billing period rollover.
   - **No rollover** by default.
2. **Purchased Top-Up Credits** (`credit_lots` + `credit_accounts.purchased_credits`):
   - Tracked separately per purchase with **12-month expiry** (`KREVIORA_TOPUP_EXPIRY_MONTHS=12`).
   - Never expired by monthly subscription resets.
3. **Consumption Order**: Included monthly credits **FIRST**, then oldest non-expired purchased lots (`expires_at ASC, id ASC`).
4. **Refunds / Releases**: `CreditLedgerService::release()` restores exact `included_reserved` and `lot_allocations` back to their original buckets.
5. **AI Operation Costs** (server-authoritative via `config/credits.php`):
   - Website generation: `10` credits
   - Section regeneration: `2` credits
   - Fact extraction: `3` credits

---

## 3. Razorpay Integration & Security Boundaries

- **Adapter:** `app/Services/RazorpayService.php` (Laravel HTTP client + strict TLS via `GeminiService::resolveTlsVerifyOption()`; zero extra paid/third-party SDK dependencies).
- **Separate APIs:**
  - Recurring subscriptions → **Subscriptions API** (`POST /v1/subscriptions`), verified via `HMAC-SHA256(razorpay_payment_id|razorpay_subscription_id, key_secret)`.
  - One-time credit top-ups → **Orders API** (`POST /v1/orders`), verified via `HMAC-SHA256(razorpay_order_id|razorpay_payment_id, key_secret)`.
- **Webhooks:** `POST /webhooks/razorpay` (narrow CSRF exception in `bootstrap/app.php`), verified via `X-Razorpay-Signature` against the **exact raw request body** (`$request->getContent()`), persisted in `webhook_events` with a unique DB constraint on `event_id` (`X-Razorpay-Event-Id`).
- **Selected Event Set:** `payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed`, `subscription.authenticated`, `subscription.activated`, `subscription.charged`, `subscription.pending`, `subscription.halted`, `subscription.cancelled`, `subscription.paused`, `subscription.resumed`, `subscription.completed`, `subscription.updated`.
- **No Unverified Activation:**
  - `payment.authorized` never grants credits; fulfillment requires `captured`.
  - Browser callbacks mark `verification_pending` and fetch authoritative provider state before updating entitlements.
- **Mode Guard:** Non-test `RAZORPAY_MODE` or any `rzp_live_` key ID fails closed automatically.

---

## 4. Razorpay Test Mode Operator Setup

1. Sign in to the Razorpay Dashboard and switch to **Test Mode**.
2. Go to **Account & Settings → API Keys → Generate Test Key**:
   - Copy Key ID → `RAZORPAY_KEY_ID`
   - Copy Key Secret → `RAZORPAY_KEY_SECRET`
3. Go to **Subscriptions → Plans → Create New Plan** (create all 4 plans matching `config/credits.php` amounts in INR):
   - Individual Pro Monthly (`₹799`, every 1 month) → `RAZORPAY_PLAN_INDIVIDUAL_MONTHLY`
   - Individual Pro Annual (`₹7,990`, every 1 year) → `RAZORPAY_PLAN_INDIVIDUAL_ANNUAL`
   - Agency Workspace Monthly (`₹2,499`, every 1 month) → `RAZORPAY_PLAN_AGENCY_MONTHLY`
   - Agency Workspace Annual (`₹24,990`, every 1 year) → `RAZORPAY_PLAN_AGENCY_ANNUAL`
4. Go to **Account & Settings → Webhooks → Add New Webhook**:
   - Webhook URL: `https://<your-staging-host>/webhooks/razorpay`
   - Secret: generate a strong random string → `RAZORPAY_WEBHOOK_SECRET`
   - Enable the 16 events listed in §3.
5. For local webhook testing, tunnel port `8000` with Cloudflare Tunnel / ngrok over HTTPS and point the Test Mode webhook URL to `https://<tunnel>/webhooks/razorpay`.

---

## 5. Migration & Rollback Notes

- Migration: `database/migrations/2026_12_30_140000_create_screen08_commercial_billing_tables.php`
- Forward-safe and guarded with `Schema::hasColumn` / `Schema::hasTable`; tested **syntactically only** pending staging PostgreSQL verification.
- Rollback: `php artisan migrate:rollback --step=1` drops `webhook_events`, `credit_lots`, `payment_transactions`, `credit_packs` and added columns without deleting Screen 07 ledger/workspace history or customer projects.

---

## 6. Deferred Live-Mode Launch Checklist (Do NOT Enable Now)

- [ ] Complete `docs/testing/SCREEN_08_TEST_PLAN.md` in Razorpay Test Mode & PostgreSQL staging.
- [ ] Confirm final commercial pricing, unit economics, and credit pack catalogue.
- [ ] Confirm GST registration, tax rate (`KREVIORA_TAX_MODE`, `KREVIORA_TAX_RATE_BPS`), and legal invoice template.
- [ ] Document refund, chargeback, and dispute policy.
- [ ] Obtain Razorpay live KYC approval, generate live keys & live plans, and explicitly review enabling live mode in code/config.
