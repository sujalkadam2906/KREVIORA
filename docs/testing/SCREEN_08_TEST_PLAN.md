# KREVIORA — Screen 08 Comprehensive Test Plan

> **Status:** **NOT YET EXECUTED** — Comprehensive testing is intentionally deferred to the dedicated QA acceptance milestone following Screen 08 implementation and preview/staging preparation.

---

## 1. Payment Verification Tests
| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| PAY-01 | Valid Standard Checkout order signature (`order_id\|payment_id`) | Accepted; verifies payment via Razorpay API | **NOT YET EXECUTED** |
| PAY-02 | Invalid/tampered order signature | Rejected (`422`), `INVALID_SIGNATURE` logged, no credits granted | **NOT YET EXECUTED** |
| PAY-03 | Valid subscription signature (`payment_id\|subscription_id`) | Accepted; fetches authoritative subscription state | **NOT YET EXECUTED** |
| PAY-04 | Invalid/tampered subscription signature | Rejected (`422`), entitlements unchanged | **NOT YET EXECUTED** |
| PAY-05 | Cross-workspace `payment_transaction_id` tampering | Rejected (`404` / `403`) | **NOT YET EXECUTED** |
| PAY-06 | `payment.authorized` without `captured` | Marked `authorized`; credits NOT granted | **NOT YET EXECUTED** |
| PAY-07 | Amount or currency mismatch between order and payment | Marked `failed` (`AMOUNT_OR_ORDER_MISMATCH`), credits NOT granted | **NOT YET EXECUTED** |
| PAY-08 | Failed or dismissed checkout modal | Warning shown; no fake success state | **NOT YET EXECUTED** |
| PAY-09 | Browser closed/refreshed after payment | Webhook / `Sync status` reconciles state independently | **NOT YET EXECUTED** |
| PAY-10 | Provider API timeout during checkout creation | Transaction stays `failed`/`pending`; retry safe via idempotency key | **NOT YET EXECUTED** |
| PAY-11 | Double-click checkout button | Reuses active pending attempt; no duplicate provider subscription | **NOT YET EXECUTED** |

## 2. Webhook Tests
| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| WH-01 | Valid `X-Razorpay-Signature` on exact raw body | Accepted (`200`), persisted in `webhook_events` | **NOT YET EXECUTED** |
| WH-02 | Invalid signature / missing header | Rejected (`400`), zero state changes | **NOT YET EXECUTED** |
| WH-03 | Duplicate `X-Razorpay-Event-Id` delivery | Returns `200 duplicate_ignored`, zero double grants | **NOT YET EXECUTED** |
| WH-04 | Concurrent duplicate deliveries | DB unique constraint prevents double processing | **NOT YET EXECUTED** |
| WH-05 | Out-of-order events (`activated` before `authenticated`) | Authoritative `fetchSubscription` prevents regression | **NOT YET EXECUTED** |
| WH-06 | Handler throws exception mid-processing | Event marked `failed`, returns `500` for Razorpay retry | **NOT YET EXECUTED** |
| WH-07 | Unknown event type | Safely recorded and acknowledged (`200`) | **NOT YET EXECUTED** |
| WH-08 | Missing `RAZORPAY_WEBHOOK_SECRET` | Returns `503 webhook_not_configured` (fail closed) | **NOT YET EXECUTED** |

## 3. Subscription Lifecycle Tests
| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| SUB-01 | New paid subscription (monthly & annual) | Activates only after authoritative provider `active` state | **NOT YET EXECUTED** |
| SUB-02 | Recurring `subscription.charged` renewal | Advances period, resets included credits once (no rollover) | **NOT YET EXECUTED** |
| SUB-03 | Failed renewal (`subscription.pending`) | Enters `grace_period` (7 days); published sites stay live | **NOT YET EXECUTED** |
| SUB-04 | Grace period expiration | Reverts cleanly to Free Starter; preserves all existing data | **NOT YET EXECUTED** |
| SUB-05 | `subscription.halted` | Blocks new paid actions; shows clear attention banner | **NOT YET EXECUTED** |
| SUB-06 | Cancel at period end | Syncs `cancel_at_cycle_end=1`; retains access until end date | **NOT YET EXECUTED** |
| SUB-07 | Scheduled downgrade (`agency → pro` or `pro → free`) | Applies at period boundary; preserves over-limit resources | **NOT YET EXECUTED** |
| SUB-08 | `subscription.paused`, `resumed`, `completed`, `cancelled` | Mapped cleanly to internal state machine | **NOT YET EXECUTED** |

## 4. Credits, Top-Ups & Entitlements
| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| CR-01 | Top-up grant exactly once (callback + webhook) | One `credit_lots` row and one `grant` ledger entry | **NOT YET EXECUTED** |
| CR-02 | Consumption order | Included monthly credits consumed BEFORE purchased lots | **NOT YET EXECUTED** |
| CR-03 | Failed AI generation release with mixed buckets | Exact `included_reserved` and `lot_allocations` restored | **NOT YET EXECUTED** |
| CR-04 | Monthly renewal with active top-up lot | Expires leftover included credits; preserves top-up lot | **NOT YET EXECUTED** |
| CR-05 | Top-up lot 12-month expiry | `expireOverdueLots()` expires lot & writes `expire` entry | **NOT YET EXECUTED** |
| CR-06 | Refunded top-up webhook | Revokes remaining unspent lot credits; never drives balance negative | **NOT YET EXECUTED** |
| CR-07 | Concurrent AI requests on PostgreSQL | `SELECT ... FOR UPDATE` prevents negative balance/double spend | **NOT YET EXECUTED** |
| ENT-01 | Project, published-site, domain, seat limits | Enforced server-side; republishing live site allowed at limit | **NOT YET EXECUTED** |
| ENT-02 | Existing over-limit account (e.g. 8/3 projects) | Preserved intact; shows over-limit warning; blocks 9th project | **NOT YET EXECUTED** |
| ENT-03 | Non-owner / removed member billing access | Returns `403` on checkout, verify, cancel, downgrade | **NOT YET EXECUTED** |

## 5. UI, Responsive & Infrastructure Checks
| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| UI-01 | Desktop (`1440×900`), Tablet (`768×1024`), Mobile (`390×844`) | Zero horizontal overflow, readable tables/cards, keyboard focus | **NOT YET EXECUTED** |
| UI-02 | Unconfigured / Test Mode / Live-blocked banners | Honest status; no fake checkout success | **NOT YET EXECUTED** |
| UI-03 | Monthly vs Annual toggle & tax label | Accurate upfront annual charge & effective monthly equiv. | **NOT YET EXECUTED** |
| UI-04 | Payment history, credit ledger, usage history tabs | Reconciles accurately with backend DB | **NOT YET EXECUTED** |
| INF-01 | SQLite local migration & rollback | Forward & rollback clean without data loss | **NOT YET EXECUTED** |
| INF-02 | PostgreSQL staging migration & concurrency | Verified on staging Supabase/Postgres | **NOT YET EXECUTED** |
| INF-03 | HTTPS webhook reachability on preview host | Razorpay Test Mode webhook delivers `200 OK` | **NOT YET EXECUTED** |
