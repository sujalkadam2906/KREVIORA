# KREVIORA — Screen 03 Audit & Screen 07 Implementation Report

## 1. Screen 03 Audit Findings & Fixes
- **Duplicate dead branch removed**: Cleaned up duplicate `elseif ($evidence->status === 'corrupted_image')` check in `ProjectController::store()`.
- **Draft ID lookup hardening**: `ProjectController::saveDraft()` previously fell back to creating a new duplicate project when an unknown or unauthorized `project_id` was passed. It now returns `404` for missing IDs and `403` for unauthorized IDs.
- **Scheme-less URL normalization**: `ProjectController::linkValidationRules()`, `store()`, `saveDraft()`, and `updateIntake()` normalize URLs (prepending `https://` when omitted) before enforcing SSRF validation; `BusinessLinksSection.tsx` switched from `type="url"` to `type="text"` (`inputMode="url"`) so scheme-less inputs don't fail silently in browser validation.
- **Upload-first theme access**: Exposed `ThemePicker` inside `Create.tsx` when `onboarding_mode === 'upload_first'` (previously hidden with `GuidedDetailsSection`).
- **SPA unsaved-changes guard**: Added Inertia `router.on('before')` confirmation alongside `window.beforeunload` in `Create.tsx`.
- **Regression coverage**: Added `tests/Feature/Screen03AuditRemediationTest.php`.

## 2. Screen 07 Implementation Summary
- **Migrations**: `2026_12_30_100000_create_screen07_subscriptions_workspaces_credits_tables.php` (`workspaces`, `workspace_members`, `plans`, `subscriptions`, `subscription_events`, `credit_accounts`, `credit_transactions`, `credit_reservations`, `usage_records`, plus backward-compatible `workspace_id` and `current_workspace_id` backfills).
- **Services**: `PlanCatalogService`, `WorkspaceService`, `SubscriptionService`, `CreditLedgerService`, `EntitlementService`.
- **Controllers & Middleware**: `BillingController`, `HandleInertiaRequests` (`billing` shared props), `RegisteredUserController` (auto-provision), `DashboardController` (workspace-scoped projects), `ProjectController` (entitlements + atomic credit reserve/settle/release), `PublicSiteController` (workspace preview access).
- **Frontend UI**: `resources/js/Pages/Billing/Index.tsx`, `resources/js/Layouts/AppLayout.tsx`, `resources/js/Pages/Projects/Generation.tsx`, `resources/js/Pages/Projects/Create.tsx`.
- **Tests**: `tests/Feature/Screen07SubscriptionsCreditsWorkspacesTest.php` and `tests/playwright/screen03_07_qa.spec.ts`.
