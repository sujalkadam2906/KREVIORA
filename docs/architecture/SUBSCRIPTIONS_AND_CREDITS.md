# KREVIORA — Subscriptions, Workspaces, Credits & Entitlements

**Status:** Implemented (Screen 07) — Razorpay Live Checkout & Top-ups Deferred to Screen 08  
**Infrastructure Budget:** ₹0 additional spending (lazy idempotent renewal; database-backed plans, sessions, and ledger).

---

## 1. Ownership & Backward-Compatible Workspace Model

- Every user automatically receives a `personal` workspace (`workspaces.type = 'personal'`) with `owner` role in `workspace_members` via:
  - Migration `2026_12_30_100000_create_screen07_subscriptions_workspaces_credits_tables.php` (idempotent backfill for all existing users and projects).
  - `RegisteredUserController::store()` on registration.
  - `WorkspaceService::resolveCurrentWorkspace()` lazily for factory/test or existing users.
- `business_projects.user_id` is **preserved** alongside the new `business_projects.workspace_id` FK (`nullOnDelete`) for 100% backward compatibility.
- `WorkspaceService::canAccessProject()` enforces role-based permissions (`viewer` < `editor` < `admin` < `owner`), with legacy fallback to `$project->user_id === $user->id` if `workspace_id` is null.
- **Agency Workspaces**: Agency-entitled plans can create dedicated `agency` workspaces, switch active context via `POST /billing/workspaces/switch`, and manage members (`admin`, `editor`, `viewer`) with **last-owner protection**.

---

## 2. Data-Driven Plan & Entitlement Model

Configured in `config/credits.php` and persisted in `plans`:
- **`free` (`Free Starter`)**: Active & purchasable at `₹0 / month`. Dev/test defaults (`KREVIORA_FREE_MONTHLY_CREDITS=50`, `KREVIORA_FREE_PROJECT_LIMIT=3`) are configurable via env/DB.
- **`pro` (`Individual Pro`)** and **`agency` (`Agency Workspace`)**: Active catalog entries with `price_paise = null`, `monthly_credits = null`, `is_purchasable = false`, `is_commercial_finalized = false`. Self-serve upgrades to paid plans are blocked until Razorpay integration lands in Screen 08 (never fakes payment).

`EntitlementService` (`app/Services/EntitlementService.php`) is the **single source of truth** for:
- `create_project` (`max_projects`; `null` = unlimited)
- `add_custom_domain` (`can_use_custom_domain`, `max_custom_domains`)
- `add_workspace_member` (`max_team_members`)
- `create_agency_workspace` (`can_use_agency_workspace`, `max_workspaces`)
- `ai_generation`, `ai_fact_extraction`, `publish_site`, `upload_documents`

---

## 3. Credit Lifecycle, Concurrency & No-Rollover Renewal

Handled transactionally by `CreditLedgerService` (`app/Services/CreditLedgerService.php`) and `SubscriptionService` (`app/Services/SubscriptionService.php`):

1. **Lazy & Idempotent Monthly Renewal (`syncPeriodAndLazyRenewal`)**:
   - Triggered on billing views and before any credit reservation.
   - Advances expired periods in UTC while preserving `billing_anchor_day` across month-end boundaries (e.g., Jan 31 → Feb 28 → Mar 31).
   - If `cancel_at_period_end` is true past `current_period_end`, transitions subscription to `expired` instead of renewing.
   - Otherwise, under `SELECT ... FOR UPDATE` on `credit_accounts`, expires unused non-rollover credits (`type = 'expire'`, deterministic key `renewal_expire:{sub_id}:{period_start}`) and grants the cycle's monthly credits (`type = 'grant'`, key `renewal_grant:{sub_id}:{period_start}`) **at most once per period**.
2. **Pre-Flight Reservation (`reserve`)**:
   - Checks `idempotency_key` inside the row lock; rejects insufficient balance with `InsufficientCreditsException` (HTTP `402` on JSON AI endpoints).
   - Atomically decrements `available_credits`, increments `reserved_credits`, and writes `credit_transactions` (`reserve`), `credit_reservations` (`reserved`), and `usage_records` (`reserved`).
3. **Settlement (`settle`) & Refund (`release`)**:
   - Gemini / synthesis calls execute **outside** the DB lock.
   - On success: `settle()` clears `reserved_credits`, writes `settle` ledger entry with sanitized telemetry (token counts/model — never raw prompts or API keys), and marks `usage_records.status = 'succeeded'`.
   - On failure/exception: `release()` restores `available_credits`, clears `reserved_credits`, writes `release` ledger entry, and marks `usage_records.status = 'failed'`.

---

## 4. Operator & Developer Notes

- **Inspect ledger & usage**: Visit `/billing` or query `credit_transactions` and `usage_records` by `workspace_id`.
- **Configure plans / operation costs**: Edit `config/credits.php` or update `plans` rows directly once commercial pricing is approved.
- **Reconcile stuck reservations**: Call `CreditLedgerService::reconcileStaleReservations($workspace)` (runs automatically on `/billing` load for holds past `KREVIORA_CREDIT_RESERVATION_TTL`).
- **Rollback notes**: `php artisan migrate:rollback --step=1` removes Screen 07 tables and `workspace_id` / `current_workspace_id` columns cleanly without removing `business_projects.user_id`.
