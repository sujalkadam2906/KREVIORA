import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Modal from '@/Components/Modal';
import { loadRazorpayCheckoutScript } from '@/Components/Billing/loadRazorpay';

interface WorkspaceSummary {
    id: number;
    name: string;
    slug: string;
    type: 'personal' | 'agency';
    role: string;
    is_current?: boolean;
    can_manage?: boolean;
    is_owner?: boolean;
}

interface MemberItem {
    id: number;
    user_id: number;
    name: string;
    email: string;
    role: string;
    joined_at: string | null;
    is_self: boolean;
}

interface TaxBreakdown {
    subtotal_paise: number;
    tax_paise: number;
    total_paise: number;
    tax_mode: string;
    tax_label: string;
}

interface PlanItem {
    id: number;
    code: string;
    name: string;
    description: string | null;
    billing_interval: string;
    price_paise: number | null;
    annual_price_paise: number | null;
    monthly_tax?: TaxBreakdown | null;
    annual_tax?: TaxBreakdown | null;
    currency: string;
    monthly_credits: number | null;
    project_limit: number | null;
    published_site_limit: number | null;
    custom_domain_limit: number | null;
    seat_limit: number | null;
    rollover_enabled: boolean;
    is_topup_eligible: boolean;
    entitlements: Record<string, any>;
    is_purchasable: boolean;
    is_commercial_finalized: boolean;
    is_current: boolean;
    is_pending_downgrade?: boolean;
    provider_plan_configured?: {
        monthly: boolean;
        annual: boolean;
    };
}

interface CreditPackItem {
    id: number;
    code: string;
    name: string;
    description: string | null;
    credits: number;
    price_paise: number | null;
    tax?: TaxBreakdown | null;
    currency: string;
    expiry_months: number;
    is_test_only: boolean;
    is_purchasable: boolean;
}

interface ActiveLotItem {
    id: number;
    pack_code: string | null;
    remaining_credits: number;
    initial_credits: number;
    expires_at_label: string | null;
}

interface TransactionItem {
    id: number;
    type: string;
    amount: number;
    balance_after: number;
    reserved_after: number;
    status: string;
    description: string;
    bucket?: string | null;
    reference_type: string | null;
    reference_id: string | null;
    actor_name: string | null;
    created_at: string | null;
    created_at_label: string | null;
}

interface UsageItem {
    id: number;
    operation_type: string;
    units: number;
    credits_charged: number;
    status: string;
    project_id: number | null;
    project_name: string | null;
    actor_name: string | null;
    created_at: string | null;
    created_at_label: string | null;
}

interface PaymentItem {
    id: number;
    type: string;
    provider: string;
    provider_mode: string;
    provider_ref: string | null;
    item_name: string;
    billing_interval: string | null;
    subtotal_paise: number;
    tax_paise: number;
    amount_paise: number;
    refunded_amount_paise: number;
    currency: string;
    status: string;
    receipt_url: string | null;
    error_description: string | null;
    created_at: string | null;
    created_at_label: string | null;
}

interface RazorpayStatus {
    mode: string;
    live_mode_blocked: boolean;
    api_configured: boolean;
    webhook_configured: boolean;
    key_id_public: string | null;
    key_mode_mismatch: boolean;
    currency: string;
    plans: {
        pro: { monthly: boolean; annual: boolean };
        agency: { monthly: boolean; annual: boolean };
    };
    credit_packs_enabled: boolean;
}

interface BillingProps {
    workspace: WorkspaceSummary;
    workspaces: WorkspaceSummary[];
    members: MemberItem[];
    subscription: {
        id: number;
        status: string;
        provider: string | null;
        provider_status: string | null;
        billing_interval: string;
        current_period_start: string | null;
        current_period_end: string | null;
        current_period_end_label: string | null;
        cancel_at_period_end: boolean;
        cancelled_at: string | null;
        grace_period_ends_at_label: string | null;
        in_grace_period: boolean;
        pending_plan_name: string | null;
        pending_billing_interval: string | null;
        is_active: boolean;
        denial_reason: string | null;
        has_provider_subscription: boolean;
    };
    currentPlan: PlanItem | null;
    credits: {
        available: number;
        purchased: number;
        total_available: number;
        reserved: number;
        used_this_period: number;
        monthly_allowance: number | null;
        rollover_enabled: boolean;
        topup_expiry_months: number;
        active_lots: ActiveLotItem[];
    };
    usageSummary: {
        projects_used: number;
        projects_limit: number | null;
        projects_over_limit: boolean;
        published_used: number;
        published_limit: number | null;
        published_over_limit: boolean;
        domains_used: number;
        domains_limit: number | null;
        domains_over_limit: boolean;
        members_used: number;
        members_limit: number | null;
        members_over_limit: boolean;
    };
    plans: PlanItem[];
    creditPacks: CreditPackItem[];
    transactions: TransactionItem[];
    usageRecords: UsageItem[];
    payments: PaymentItem[];
    operationCosts: Record<string, number>;
    taxPolicy: {
        mode: string;
        rate_bps: number;
        label: string;
    };
    razorpay: RazorpayStatus;
}

const TX_BADGE: Record<string, { label: string; cls: string }> = {
    grant: { label: 'Grant', cls: 'bg-app-success-bg text-app-success border-app-success/25' },
    reserve: { label: 'Reserve', cls: 'bg-app-warning-bg text-app-warning border-app-warning/25' },
    settle: { label: 'Settled', cls: 'bg-teal-tint text-teal-ink border-teal/30' },
    release: { label: 'Refund', cls: 'bg-app-elevated text-app-primary border-app-border' },
    expire: { label: 'Expired', cls: 'bg-error-container text-on-error-container border-error/25' },
    admin_adjustment: { label: 'Adjustment', cls: 'bg-app-elevated text-app-secondary border-app-border' },
};

const USAGE_BADGE: Record<string, { label: string; cls: string }> = {
    succeeded: { label: 'Succeeded', cls: 'bg-app-success-bg text-app-success border-app-success/25' },
    reserved: { label: 'In progress', cls: 'bg-app-warning-bg text-app-warning border-app-warning/25' },
    failed: { label: 'Refunded', cls: 'bg-app-elevated text-app-secondary border-app-border' },
    released: { label: 'Released', cls: 'bg-app-elevated text-app-secondary border-app-border' },
};

const PAYMENT_BADGE: Record<string, { label: string; cls: string }> = {
    paid: { label: 'Paid', cls: 'bg-app-success-bg text-app-success border-app-success/25' },
    captured: { label: 'Captured', cls: 'bg-app-success-bg text-app-success border-app-success/25' },
    verification_pending: { label: 'Verifying', cls: 'bg-app-warning-bg text-app-warning border-app-warning/25' },
    authorized: { label: 'Authorized', cls: 'bg-app-warning-bg text-app-warning border-app-warning/25' },
    checkout_created: { label: 'Pending checkout', cls: 'bg-app-elevated text-app-secondary border-app-border' },
    pending: { label: 'Pending', cls: 'bg-app-elevated text-app-secondary border-app-border' },
    failed: { label: 'Failed', cls: 'bg-error-container text-on-error-container border-error/25' },
    refunded: { label: 'Refunded', cls: 'bg-app-elevated text-app-primary border-app-border' },
    partially_refunded: { label: 'Partial refund', cls: 'bg-app-elevated text-app-primary border-app-border' },
    cancelled: { label: 'Cancelled', cls: 'bg-app-elevated text-app-muted border-app-border' },
};

function formatInrPaise(paise: number | null | undefined): string {
    if (paise === null || paise === undefined) return 'TBD';
    if (paise === 0) return '₹0';
    return `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function getCsrfToken(): string {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

const PLAN_RANK: Record<string, number> = { free: 0, pro: 1, agency: 2 };

export default function BillingIndex({
    workspace,
    workspaces,
    members,
    subscription,
    currentPlan,
    credits,
    usageSummary,
    plans,
    creditPacks,
    transactions: initialTransactions,
    usageRecords: initialUsage,
    payments: initialPayments,
    operationCosts,
    taxPolicy,
    razorpay,
}: BillingProps) {
    const { flash, errors } = usePage().props as {
        flash?: { success?: string; error?: string };
        errors?: Record<string, string>;
    };

    const [interval, setInterval] = useState<'monthly' | 'annual'>(
        subscription.billing_interval === 'annual' ? 'annual' : 'monthly'
    );
    const [activeTab, setActiveTab] = useState<'ledger' | 'usage' | 'payments'>('ledger');
    const [txList, setTxList] = useState<TransactionItem[]>(initialTransactions);
    const [usageList, setUsageList] = useState<UsageItem[]>(initialUsage);
    const [paymentList, setPaymentList] = useState<PaymentItem[]>(initialPayments);
    const [txFilter, setTxFilter] = useState<string>('all');
    const [usageFilter, setUsageFilter] = useState<string>('all');
    const [loadingFeed, setLoadingFeed] = useState(false);

    const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
    const [confirmDowngrade, setConfirmDowngrade] = useState<PlanItem | null>(null);
    const [confirmRemoveMember, setConfirmRemoveMember] = useState<MemberItem | null>(null);
    const [busyAction, setBusyAction] = useState(false);
    const [checkoutBanner, setCheckoutBanner] = useState<{
        tone: 'info' | 'warning' | 'success' | 'error';
        message: string;
    } | null>(null);

    const agencyForm = useForm({ name: '' });
    const memberForm = useForm({ email: '', role: 'editor' });

    const allowance = credits.monthly_allowance ?? 0;
    const includedPct = allowance > 0 ? Math.min(100, Math.round((credits.available / allowance) * 100)) : 0;
    const canUseAgency = Boolean(currentPlan?.entitlements?.can_use_agency_workspace);
    const canBuyTopUps = Boolean(currentPlan?.entitlements?.can_buy_credit_packs ?? currentPlan?.is_topup_eligible);
    const canAddMembers = (usageSummary.members_limit ?? 1) > 1 && workspace.can_manage;
    const hasAnyOverLimit =
        usageSummary.projects_over_limit ||
        usageSummary.published_over_limit ||
        usageSummary.domains_over_limit ||
        usageSummary.members_over_limit;
    const currentRank = PLAN_RANK[currentPlan?.code || 'free'] ?? 0;

    const loadFilteredTransactions = async (type: string) => {
        setTxFilter(type);
        setLoadingFeed(true);
        try {
            const res = await fetch(`${route('billing.ledger')}?type=${encodeURIComponent(type)}`, {
                headers: { Accept: 'application/json' },
            });
            const json = await res.json();
            if (Array.isArray(json.data)) setTxList(json.data);
        } finally {
            setLoadingFeed(false);
        }
    };

    const loadFilteredUsage = async (status: string) => {
        setUsageFilter(status);
        setLoadingFeed(true);
        try {
            const res = await fetch(`${route('billing.usage')}?status=${encodeURIComponent(status)}`, {
                headers: { Accept: 'application/json' },
            });
            const json = await res.json();
            if (Array.isArray(json.data)) setUsageList(json.data);
        } finally {
            setLoadingFeed(false);
        }
    };

    const refreshPayments = async () => {
        setLoadingFeed(true);
        try {
            const res = await fetch(route('billing.payments'), { headers: { Accept: 'application/json' } });
            const json = await res.json();
            if (Array.isArray(json.data)) setPaymentList(json.data);
        } finally {
            setLoadingFeed(false);
        }
    };

    const handleStartSubscriptionCheckout = async (plan: PlanItem) => {
        if (busyAction) return;
        setBusyAction(true);
        setCheckoutBanner({ tone: 'info', message: 'Preparing Razorpay Test Mode subscription checkout…' });

        try {
            const res = await fetch(route('billing.checkout.subscription'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({
                    plan_code: plan.code,
                    interval,
                }),
            });
            const json = await res.json();
            if (!res.ok || !json.success || !json.checkout) {
                setCheckoutBanner({
                    tone: 'error',
                    message: json.message || 'Could not start subscription checkout.',
                });
                return;
            }

            const loaded = await loadRazorpayCheckoutScript();
            if (!loaded || !window.Razorpay) {
                setCheckoutBanner({
                    tone: 'error',
                    message: 'Could not load Razorpay Checkout script. Check your network connection and retry.',
                });
                return;
            }

            const ck = json.checkout;
            const rzp = new window.Razorpay({
                key: ck.key_id,
                subscription_id: ck.subscription_id,
                name: ck.name,
                description: ck.description,
                prefill: ck.prefill,
                theme: { color: '#0f766e' },
                modal: {
                    ondismiss: () => {
                        setCheckoutBanner({
                            tone: 'warning',
                            message: 'Checkout closed before completion. If you already authorized payment, status will reconcile automatically via webhook.',
                        });
                    },
                },
                handler: async (response: any) => {
                    setCheckoutBanner({
                        tone: 'info',
                        message: 'Payment received — verifying signature and authoritative subscription status…',
                    });
                    const verifyRes = await fetch(ck.verify_url, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Accept: 'application/json',
                            'X-CSRF-TOKEN': getCsrfToken(),
                        },
                        body: JSON.stringify({
                            payment_transaction_id: ck.payment_transaction_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                        }),
                    });
                    const verifyJson = await verifyRes.json();
                    if (verifyRes.ok && verifyJson.success) {
                        setCheckoutBanner({
                            tone: verifyJson.status === 'paid' ? 'success' : 'info',
                            message: verifyJson.message || 'Verification pending provider confirmation.',
                        });
                        router.reload();
                    } else {
                        setCheckoutBanner({
                            tone: 'error',
                            message: verifyJson.message || 'Signature verification failed. Entitlements were not changed.',
                        });
                    }
                },
            });
            rzp.open();
        } catch {
            setCheckoutBanner({
                tone: 'error',
                message: 'Network error while initiating checkout. No payment was recorded.',
            });
        } finally {
            setBusyAction(false);
        }
    };

    const handleStartTopUpCheckout = async (pack: CreditPackItem) => {
        if (busyAction) return;
        setBusyAction(true);
        setCheckoutBanner({ tone: 'info', message: 'Creating Razorpay Test Mode order for credit top-up…' });

        try {
            const res = await fetch(route('billing.checkout.topup'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({ pack_code: pack.code }),
            });
            const json = await res.json();
            if (!res.ok || !json.success || !json.checkout) {
                setCheckoutBanner({
                    tone: 'error',
                    message: json.message || 'Could not start credit pack checkout.',
                });
                return;
            }

            const loaded = await loadRazorpayCheckoutScript();
            if (!loaded || !window.Razorpay) {
                setCheckoutBanner({
                    tone: 'error',
                    message: 'Could not load Razorpay Checkout script. Check your network connection.',
                });
                return;
            }

            const ck = json.checkout;
            const rzp = new window.Razorpay({
                key: ck.key_id,
                amount: ck.amount_paise,
                currency: ck.currency,
                order_id: ck.order_id,
                name: ck.name,
                description: ck.description,
                prefill: ck.prefill,
                theme: { color: '#0f766e' },
                modal: {
                    ondismiss: () => {
                        setCheckoutBanner({
                            tone: 'warning',
                            message: 'Credit pack checkout closed before completion. No credits were added.',
                        });
                    },
                },
                handler: async (response: any) => {
                    setCheckoutBanner({
                        tone: 'info',
                        message: 'Payment received — verifying capture status before adding credits…',
                    });
                    const verifyRes = await fetch(ck.verify_url, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Accept: 'application/json',
                            'X-CSRF-TOKEN': getCsrfToken(),
                        },
                        body: JSON.stringify({
                            payment_transaction_id: ck.payment_transaction_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                        }),
                    });
                    const verifyJson = await verifyRes.json();
                    if (verifyRes.ok && verifyJson.success) {
                        setCheckoutBanner({
                            tone: verifyJson.status === 'paid' ? 'success' : 'info',
                            message: verifyJson.message || 'Verification pending capture confirmation.',
                        });
                        router.reload();
                    } else {
                        setCheckoutBanner({
                            tone: 'error',
                            message: verifyJson.message || 'Payment verification failed. Credits were not granted.',
                        });
                    }
                },
            });
            rzp.open();
        } catch {
            setCheckoutBanner({
                tone: 'error',
                message: 'Network error while creating credit order.',
            });
        } finally {
            setBusyAction(false);
        }
    };

    const handleSwitchWorkspace = (workspaceId: number) => {
        if (workspaceId === workspace.id || busyAction) return;
        setBusyAction(true);
        router.post(
            route('billing.workspaces.switch'),
            { workspace_id: workspaceId },
            { onFinish: () => setBusyAction(false) }
        );
    };

    const handleCancelSubscription = () => {
        setBusyAction(true);
        router.post(
            route('billing.subscription.cancel'),
            {},
            {
                onFinish: () => {
                    setBusyAction(false);
                    setConfirmCancelOpen(false);
                },
            }
        );
    };

    const handleScheduleDowngrade = () => {
        if (!confirmDowngrade) return;
        setBusyAction(true);
        router.post(
            route('billing.subscription.downgrade'),
            { plan_code: confirmDowngrade.code, interval },
            {
                onFinish: () => {
                    setBusyAction(false);
                    setConfirmDowngrade(null);
                },
            }
        );
    };

    const handleRemoveMember = () => {
        if (!confirmRemoveMember) return;
        setBusyAction(true);
        router.delete(route('billing.members.destroy', confirmRemoveMember.id), {
            onFinish: () => {
                setBusyAction(false);
                setConfirmRemoveMember(null);
            },
        });
    };

    const errorMessages = Object.values(errors || {}).filter(Boolean);

    return (
        <AppLayout title="Billing & Usage" breadcrumb="Plans, payments & credits" projectCount={usageSummary.projects_used}>
            <Head title="Billing & Usage — KREVIORA" />

            <div className="space-y-6">
                {/* Flash, Checkout & Error Banners */}
                {flash?.success && (
                    <div
                        role="status"
                        className="rounded-xl border border-app-success/30 bg-app-success-bg px-4 py-3 font-body text-[13px] font-medium text-app-success flex items-center gap-2"
                    >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">check_circle</span>
                        <span>{flash.success}</span>
                    </div>
                )}

                {checkoutBanner && (
                    <div
                        role={checkoutBanner.tone === 'error' ? 'alert' : 'status'}
                        className={`rounded-xl border px-4 py-3 font-body text-[13px] font-medium flex items-center justify-between gap-3 ${
                            checkoutBanner.tone === 'success'
                                ? 'border-app-success/30 bg-app-success-bg text-app-success'
                                : checkoutBanner.tone === 'error'
                                  ? 'border-error/30 bg-error-container/75 text-on-error-container'
                                  : checkoutBanner.tone === 'warning'
                                    ? 'border-app-warning/30 bg-app-warning-bg text-app-warning'
                                    : 'border-teal/30 bg-teal-tint/60 text-teal-ink'
                        }`}
                    >
                        <span>{checkoutBanner.message}</span>
                        <button
                            type="button"
                            onClick={() => setCheckoutBanner(null)}
                            className="text-[12px] underline underline-offset-2 shrink-0"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {(flash?.error || errorMessages.length > 0) && (
                    <div
                        role="alert"
                        className="rounded-xl border border-error/30 bg-error-container/75 px-4 py-3 space-y-1 text-on-error-container"
                    >
                        {flash?.error && <p className="font-body text-[13px] font-medium">{flash.error}</p>}
                        {errorMessages.map((msg, i) => (
                            <p key={i} className="font-body text-[13px] font-medium">{msg}</p>
                        ))}
                    </div>
                )}

                {/* 1. Active Workspace & Subscription Status */}
                <section className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal">
                                    Active Workspace
                                </span>
                                <span className="rounded-full border border-app-border bg-app-elevated px-2.5 py-0.5 font-mono text-[10.5px] text-app-secondary capitalize">
                                    {workspace.type} · {workspace.role}
                                </span>
                                <span
                                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] uppercase ${
                                        subscription.in_grace_period
                                            ? 'bg-app-warning-bg text-app-warning border-app-warning/30'
                                            : subscription.is_active
                                              ? 'bg-app-success-bg text-app-success border-app-success/25'
                                              : 'bg-error-container text-on-error-container border-error/25'
                                    }`}
                                >
                                    {subscription.status.replace(/_/g, ' ')}
                                </span>
                                <span className="rounded-full border border-app-border bg-app-elevated px-2.5 py-0.5 font-mono text-[10px] uppercase text-app-muted">
                                    {razorpay.mode} mode
                                </span>
                            </div>

                            <h2 className="font-headline text-[22px] sm:text-[24px] font-bold text-app-primary truncate">
                                {workspace.name} — {currentPlan?.name || 'Free Starter'}
                            </h2>

                            <p className="font-body text-[13px] text-app-secondary">
                                {subscription.in_grace_period
                                    ? `Payment attention needed — grace period active until ${subscription.grace_period_ends_at_label}. Existing published sites remain online during grace.`
                                    : subscription.cancel_at_period_end
                                      ? `Cancellation scheduled — access remains active until ${subscription.current_period_end_label}.`
                                      : subscription.pending_plan_name
                                        ? `Scheduled downgrade to ${subscription.pending_plan_name} (${subscription.pending_billing_interval}) on ${subscription.current_period_end_label}. Existing resources will be preserved.`
                                        : subscription.current_period_end_label
                                          ? `Billing cycle resets on ${subscription.current_period_end_label} (${subscription.billing_interval}, no included credit rollover).`
                                          : 'Active subscription.'}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {subscription.has_provider_subscription && (
                                <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => router.post(route('billing.subscription.sync'))}
                                    className="min-h-[38px] px-3.5 rounded-lg border border-app-border bg-app-surface text-app-primary font-label text-[12.5px] font-medium hover:bg-app-elevated disabled:opacity-50"
                                >
                                    Sync status
                                </button>
                            )}
                            {currentPlan?.code !== 'free' && subscription.is_active && workspace.is_owner && (
                                subscription.cancel_at_period_end ? (
                                    <button
                                        type="button"
                                        disabled={busyAction}
                                        onClick={() => router.post(route('billing.subscription.resume'))}
                                        className="min-h-[38px] px-3.5 rounded-lg border border-teal/40 bg-teal-tint text-teal-ink font-label text-[12.5px] font-semibold hover:opacity-90 disabled:opacity-50"
                                    >
                                        Resume renewal
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={busyAction}
                                        onClick={() => setConfirmCancelOpen(true)}
                                        className="min-h-[38px] px-3.5 rounded-lg border border-app-border bg-app-surface text-app-secondary hover:text-error hover:border-error/30 font-label text-[12.5px] font-medium disabled:opacity-50"
                                    >
                                        Cancel at period end
                                    </button>
                                )
                            )}
                        </div>
                    </div>

                    {/* Operator / Configuration Status Notice */}
                    {razorpay.live_mode_blocked || razorpay.key_mode_mismatch ? (
                        <div className="rounded-lg border border-error/30 bg-error-container/60 px-4 py-3 flex items-start gap-2.5 text-on-error-container">
                            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">shield</span>
                            <p className="font-body text-[12.5px] leading-[18px]">
                                <strong>Live payment mode is blocked:</strong> Screen 08 permits Razorpay <strong>Test Mode</strong> only. Live keys or non-test modes fail closed automatically.
                            </p>
                        </div>
                    ) : !razorpay.api_configured ? (
                        <div className="rounded-lg border border-app-border bg-app-elevated/70 px-4 py-3 flex items-start gap-2.5">
                            <span className="material-symbols-outlined text-[18px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal shrink-0 mt-0.5" aria-hidden="true">info</span>
                            <p className="font-body text-[12.5px] leading-[18px] text-app-secondary">
                                <strong className="text-app-primary">Test checkout not configured:</strong> Add Razorpay Test Mode credentials (<span className="font-mono text-[11px]">RAZORPAY_KEY_ID</span>, <span className="font-mono text-[11px]">RAZORPAY_KEY_SECRET</span>, <span className="font-mono text-[11px]">RAZORPAY_WEBHOOK_SECRET</span>, and provider plan IDs) on the server to enable test payments. Billing overview, credits, and entitlements remain fully active.
                            </p>
                        </div>
                    ) : (
                        <div className="rounded-lg border border-teal/25 bg-teal-tint/40 px-4 py-3 flex items-start gap-2.5">
                            <span className="material-symbols-outlined text-[18px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal shrink-0 mt-0.5" aria-hidden="true">verified_user</span>
                            <p className="font-body text-[12.5px] leading-[18px] text-app-secondary">
                                <strong className="text-app-primary">Razorpay Test Mode connected:</strong> Live payments are disabled. Webhook signing secret is {razorpay.webhook_configured ? 'configured' : 'not yet configured'}.
                            </p>
                        </div>
                    )}

                    {/* Non-destructive Over-Limit Notice */}
                    {hasAnyOverLimit && (
                        <div
                            role="status"
                            className="rounded-lg border border-app-warning/35 bg-app-warning-bg px-4 py-3 flex items-start gap-2.5 text-app-warning"
                        >
                            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">warning</span>
                            <p className="font-body text-[12.5px] leading-[18px]">
                                <strong>Existing resources preserved (over current plan limit):</strong> Your existing projects, published sites, domains, and members are never deleted automatically. New actions that increase an over-limit quota are blocked until you upgrade or reduce usage.
                            </p>
                        </div>
                    )}
                </section>

                {/* 2. Credits & Quota Summary */}
                <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="rounded-xl border border-app-border bg-app-surface p-5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10.5px] uppercase tracking-wider text-app-muted">Total Credits</span>
                            <span className="material-symbols-outlined text-[18px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">bolt</span>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="font-headline text-[26px] font-bold text-app-primary tabular-nums">
                                {credits.total_available}
                            </span>
                            <span className="font-mono text-[11px] text-app-secondary">available</span>
                        </div>
                        {allowance > 0 && (
                            <div className="h-1.5 w-full rounded-full bg-app-elevated overflow-hidden border border-app-border/60">
                                <div className="h-full rounded-full bg-teal transition-[width]" style={{ width: `${includedPct}%` }} />
                            </div>
                        )}
                        <p className="font-body text-[11.5px] text-app-secondary">
                            {credits.available} included / {allowance} monthly · {credits.purchased} purchased top-up
                            {credits.reserved > 0 ? ` · ${credits.reserved} reserved` : ''}
                        </p>
                    </div>

                    <div className="rounded-xl border border-app-border bg-app-surface p-5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10.5px] uppercase tracking-wider text-app-muted">Projects &amp; Sites</span>
                            <span className="material-symbols-outlined text-[18px] text-app-secondary" aria-hidden="true">web</span>
                        </div>
                        <div className="space-y-1.5 text-[13px]">
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-body text-app-secondary">Projects</span>
                                <span className={`font-mono font-semibold tabular-nums ${usageSummary.projects_over_limit ? 'text-app-warning' : 'text-app-primary'}`}>
                                    {usageSummary.projects_used} / {usageSummary.projects_limit ?? '∞'}
                                    {usageSummary.projects_over_limit ? ' (over)' : ''}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-body text-app-secondary">Published sites</span>
                                <span className={`font-mono font-semibold tabular-nums ${usageSummary.published_over_limit ? 'text-app-warning' : 'text-app-primary'}`}>
                                    {usageSummary.published_used} / {usageSummary.published_limit ?? '∞'}
                                    {usageSummary.published_over_limit ? ' (over)' : ''}
                                </span>
                            </div>
                        </div>
                        <p className="font-body text-[11.5px] text-app-muted">
                            {credits.used_this_period} credits settled this billing cycle.
                        </p>
                    </div>

                    <div className="rounded-xl border border-app-border bg-app-surface p-5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10.5px] uppercase tracking-wider text-app-muted">Domains &amp; Seats</span>
                            <span className="material-symbols-outlined text-[18px] text-app-secondary" aria-hidden="true">group</span>
                        </div>
                        <div className="space-y-1.5 text-[13px]">
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-body text-app-secondary">Custom domains</span>
                                <span className={`font-mono font-semibold tabular-nums ${usageSummary.domains_over_limit ? 'text-app-warning' : 'text-app-primary'}`}>
                                    {usageSummary.domains_used} / {usageSummary.domains_limit ?? '∞'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-body text-app-secondary">Workspace seats</span>
                                <span className={`font-mono font-semibold tabular-nums ${usageSummary.members_over_limit ? 'text-app-warning' : 'text-app-primary'}`}>
                                    {usageSummary.members_used} / {usageSummary.members_limit ?? '∞'}
                                </span>
                            </div>
                        </div>
                        <p className="font-body text-[11.5px] text-app-muted">
                            Platform path/subdomains do not count toward domain slots.
                        </p>
                    </div>

                    <div className="rounded-xl border border-app-border bg-app-surface p-5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10.5px] uppercase tracking-wider text-app-muted">AI Credit Costs</span>
                            <span className="material-symbols-outlined text-[18px] text-app-secondary" aria-hidden="true">receipt_long</span>
                        </div>
                        <dl className="space-y-1 text-[12px]">
                            <div className="flex justify-between">
                                <dt className="font-body text-app-secondary">Website synthesis</dt>
                                <dd className="font-mono font-semibold text-app-primary">{operationCosts.website_generation ?? 10} cr</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="font-body text-app-secondary">Section regen</dt>
                                <dd className="font-mono font-semibold text-app-primary">{operationCosts.section_regeneration ?? 2} cr</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="font-body text-app-secondary">Failed AI call</dt>
                                <dd className="font-mono font-semibold text-app-success">Auto-refund</dd>
                            </div>
                        </dl>
                    </div>
                </section>

                {/* 3. Plan Comparison & Monthly/Annual Toggle */}
                <section className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                        <div>
                            <h3 className="font-title text-[17px] font-semibold text-app-primary">
                                Plans &amp; entitlements
                            </h3>
                            <p className="font-body text-[12.5px] text-app-secondary">
                                Proposed India-first INR pricing (configurable hypothesis). {taxPolicy.label}.
                            </p>
                        </div>

                        <div
                            role="group"
                            aria-label="Billing interval"
                            className="inline-flex rounded-lg border border-app-border bg-app-elevated p-1 self-start"
                        >
                            <button
                                type="button"
                                aria-pressed={interval === 'monthly'}
                                onClick={() => setInterval('monthly')}
                                className={`px-3.5 py-1.5 rounded-md font-label text-[12.5px] font-semibold transition-colors ${
                                    interval === 'monthly'
                                        ? 'bg-app-surface text-app-primary shadow-sm'
                                        : 'text-app-secondary hover:text-app-primary'
                                }`}
                            >
                                Monthly
                            </button>
                            <button
                                type="button"
                                aria-pressed={interval === 'annual'}
                                onClick={() => setInterval('annual')}
                                className={`px-3.5 py-1.5 rounded-md font-label text-[12.5px] font-semibold transition-colors ${
                                    interval === 'annual'
                                        ? 'bg-app-surface text-app-primary shadow-sm'
                                        : 'text-app-secondary hover:text-app-primary'
                                }`}
                            >
                                Annual (2 months off)
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {plans.map((plan) => {
                            const pricePaise = interval === 'annual' ? plan.annual_price_paise : plan.price_paise;
                            const monthlyEquiv =
                                interval === 'annual' && plan.annual_price_paise
                                    ? Math.round(plan.annual_price_paise / 12)
                                    : null;
                            const targetRank = PLAN_RANK[plan.code] ?? 0;
                            const isUpgrade = targetRank > currentRank;
                            const isDowngrade = targetRank < currentRank;
                            const providerReady =
                                plan.code === 'free' ||
                                (razorpay.api_configured &&
                                    !razorpay.live_mode_blocked &&
                                    Boolean(plan.provider_plan_configured?.[interval]));

                            return (
                                <article
                                    key={plan.id}
                                    className={`rounded-xl border p-5 flex flex-col justify-between gap-5 ${
                                        plan.is_current
                                            ? 'border-teal bg-app-surface ring-1 ring-teal/30'
                                            : 'border-app-border bg-app-surface'
                                    }`}
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <h4 className="font-title text-[16px] font-semibold text-app-primary">
                                                {plan.name}
                                            </h4>
                                            {plan.is_current && (
                                                <span className="rounded-full bg-teal-tint border border-teal/30 px-2.5 py-0.5 font-mono text-[10px] font-medium text-teal-ink">
                                                    Current
                                                </span>
                                            )}
                                            {plan.is_pending_downgrade && !plan.is_current && (
                                                <span className="rounded-full bg-app-warning-bg border border-app-warning/30 px-2.5 py-0.5 font-mono text-[10px] font-medium text-app-warning">
                                                    Scheduled
                                                </span>
                                            )}
                                        </div>

                                        <div>
                                            <p className="font-headline text-[22px] font-bold text-app-primary tabular-nums">
                                                {formatInrPaise(pricePaise)}
                                                <span className="font-body text-[12.5px] font-normal text-app-secondary ml-1">
                                                    / {interval === 'annual' ? 'year' : 'month'}
                                                </span>
                                            </p>
                                            {monthlyEquiv !== null && monthlyEquiv > 0 && (
                                                <p className="font-mono text-[11px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal">
                                                    {formatInrPaise(monthlyEquiv)}/mo equiv. · charged upfront annually
                                                </p>
                                            )}
                                        </div>

                                        {plan.description && (
                                            <p className="font-body text-[12.5px] leading-[18px] text-app-secondary">
                                                {plan.description}
                                            </p>
                                        )}

                                        <ul className="space-y-1.5 pt-2 border-t border-app-border font-body text-[12.5px] text-app-secondary">
                                            <li className="flex items-center gap-2">
                                                <span className="material-symbols-outlined text-[16px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">check</span>
                                                <span>{plan.monthly_credits ?? 0} monthly AI credits (no rollover)</span>
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <span className="material-symbols-outlined text-[16px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">check</span>
                                                <span>Up to {plan.project_limit ?? '∞'} projects · {plan.published_site_limit ?? '∞'} published site(s)</span>
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <span className="material-symbols-outlined text-[16px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">check</span>
                                                <span>Up to {plan.custom_domain_limit ?? '∞'} custom domain(s)</span>
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <span className="material-symbols-outlined text-[16px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">check</span>
                                                <span>{plan.seat_limit ?? 1} workspace seat(s) incl. owner</span>
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <span className="material-symbols-outlined text-[16px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">
                                                    {plan.is_topup_eligible ? 'check' : 'remove'}
                                                </span>
                                                <span>{plan.is_topup_eligible ? 'Optional credit top-ups eligible' : 'No credit top-ups'}</span>
                                            </li>
                                        </ul>
                                    </div>

                                    {plan.is_current ? (
                                        <div className="min-h-[40px] px-4 rounded-lg border border-app-border bg-app-elevated flex items-center justify-center font-label text-[12.5px] font-semibold text-app-secondary">
                                            Active workspace plan
                                        </div>
                                    ) : isUpgrade ? (
                                        providerReady && workspace.is_owner ? (
                                            <button
                                                type="button"
                                                disabled={busyAction}
                                                onClick={() => handleStartSubscriptionCheckout(plan)}
                                                className="w-full min-h-[40px] px-4 rounded-lg bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[13px] font-semibold hover:bg-app-accent-hover disabled:opacity-50"
                                            >
                                                Subscribe ({razorpay.mode} mode)
                                            </button>
                                        ) : (
                                            <div className="min-h-[40px] px-3 rounded-lg border border-dashed border-app-border bg-app-elevated/60 flex items-center justify-center text-center font-label text-[12px] text-app-muted">
                                                {!workspace.is_owner
                                                    ? 'Owner only'
                                                    : 'Test checkout not configured'}
                                            </div>
                                        )
                                    ) : isDowngrade ? (
                                        <button
                                            type="button"
                                            disabled={busyAction || !workspace.is_owner || Boolean(plan.is_pending_downgrade)}
                                            onClick={() => setConfirmDowngrade(plan)}
                                            className="w-full min-h-[40px] px-4 rounded-lg border border-app-border bg-app-surface text-app-primary font-label text-[12.5px] font-medium hover:bg-app-elevated disabled:opacity-50"
                                        >
                                            {plan.is_pending_downgrade ? 'Downgrade scheduled' : `Schedule downgrade to ${plan.name}`}
                                        </button>
                                    ) : null}
                                </article>
                            );
                        })}
                    </div>
                </section>

                {/* 4. One-Time Credit Top-Up Packs */}
                <section className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <h3 className="font-title text-[16px] font-semibold text-app-primary">
                                One-time credit top-up packs
                            </h3>
                            <p className="font-body text-[12.5px] text-app-secondary">
                                Included monthly credits are consumed first, then purchased top-ups. Purchased credits expire after <strong>{credits.topup_expiry_months} months</strong>.
                            </p>
                        </div>
                        <span className="rounded-full border border-app-border bg-app-elevated px-2.5 py-0.5 font-mono text-[10px] uppercase text-app-muted self-start">
                            Test catalogue
                        </span>
                    </div>

                    {credits.active_lots.length > 0 && (
                        <div className="rounded-lg border border-app-border bg-app-elevated/40 p-3 space-y-1.5">
                            <p className="font-mono text-[10.5px] uppercase tracking-wider text-app-muted">
                                Active purchased credit lots
                            </p>
                            <ul className="space-y-1 text-[12.5px]">
                                {credits.active_lots.map((lot) => (
                                    <li key={lot.id} className="flex items-center justify-between gap-2">
                                        <span className="font-body text-app-primary">
                                            {lot.pack_code || 'Credit lot'} — <strong className="font-mono">{lot.remaining_credits}</strong> / {lot.initial_credits} remaining
                                        </span>
                                        <span className="font-mono text-[11px] text-app-muted">
                                            Expires {lot.expires_at_label || '—'}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {creditPacks.map((pack) => {
                            const ready =
                                canBuyTopUps &&
                                pack.is_purchasable &&
                                razorpay.api_configured &&
                                !razorpay.live_mode_blocked &&
                                workspace.is_owner;
                            return (
                                <div
                                    key={pack.id}
                                    className="rounded-lg border border-app-border bg-app-elevated/30 p-4 flex flex-col justify-between gap-3"
                                >
                                    <div className="space-y-1.5">
                                        <h4 className="font-label text-[14px] font-semibold text-app-primary">
                                            {pack.name}
                                        </h4>
                                        <p className="font-headline text-[19px] font-bold text-app-primary tabular-nums">
                                            {formatInrPaise(pack.price_paise)}
                                            <span className="font-body text-[11.5px] font-normal text-app-muted ml-1">one-time</span>
                                        </p>
                                        {pack.description && (
                                            <p className="font-body text-[12px] text-app-secondary">{pack.description}</p>
                                        )}
                                    </div>
                                    {ready ? (
                                        <button
                                            type="button"
                                            disabled={busyAction}
                                            onClick={() => handleStartTopUpCheckout(pack)}
                                            className="w-full min-h-[38px] px-3 rounded-lg bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[12.5px] font-semibold hover:bg-app-accent-hover disabled:opacity-50"
                                        >
                                            Buy pack (Test Mode)
                                        </button>
                                    ) : (
                                        <div className="min-h-[38px] px-3 rounded-lg border border-dashed border-app-border flex items-center justify-center text-center font-label text-[11.5px] text-app-muted">
                                            {!canBuyTopUps
                                                ? 'Requires Pro or Agency plan'
                                                : !pack.is_purchasable
                                                  ? 'Pack checkout disabled (config)'
                                                  : 'Test checkout not configured'}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* 5. Workspaces & Agency Team Access */}
                <section className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h3 className="font-title text-[16px] font-semibold text-app-primary">
                                Workspaces &amp; team access
                            </h3>
                            <p className="font-body text-[12.5px] text-app-secondary">
                                Projects, subscriptions, and AI credits are isolated per workspace.
                            </p>
                        </div>
                        <span className="font-mono text-[11px] text-app-muted">
                            {usageSummary.members_used} / {usageSummary.members_limit ?? '∞'} seats
                        </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <p className="font-mono text-[10.5px] uppercase tracking-wider text-app-muted">
                                Your Workspaces ({workspaces.length})
                            </p>
                            <div className="space-y-2">
                                {workspaces.map((ws) => (
                                    <div
                                        key={ws.id}
                                        className={`rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                                            ws.is_current
                                                ? 'border-teal bg-teal-tint/40'
                                                : 'border-app-border bg-app-elevated/40'
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <p className="font-label text-[13px] font-semibold text-app-primary truncate">{ws.name}</p>
                                            <p className="font-mono text-[10.5px] text-app-secondary capitalize">{ws.type} · {ws.role}</p>
                                        </div>
                                        {ws.is_current ? (
                                            <span className="font-mono text-[10.5px] text-teal-ink font-medium shrink-0">Active</span>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={busyAction}
                                                onClick={() => handleSwitchWorkspace(ws.id)}
                                                className="px-3 py-1.5 rounded-md border border-app-border bg-app-surface font-label text-[12px] font-medium text-app-primary hover:bg-app-elevated shrink-0"
                                            >
                                                Switch
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <p className="font-mono text-[10.5px] uppercase tracking-wider text-app-muted">
                                Create Agency Workspace
                            </p>
                            {canUseAgency ? (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        agencyForm.post(route('billing.workspaces.store'), {
                                            onSuccess: () => agencyForm.reset(),
                                        });
                                    }}
                                    className="rounded-lg border border-app-border bg-app-elevated/40 p-3.5 space-y-2.5"
                                >
                                    <label htmlFor="agency-ws-name" className="block font-label text-[12.5px] font-medium text-app-primary">
                                        Client or agency workspace name
                                    </label>
                                    <div className="flex flex-col sm:flex-row gap-2">
                                        <input
                                            id="agency-ws-name"
                                            type="text"
                                            required
                                            value={agencyForm.data.name}
                                            onChange={(e) => agencyForm.setData('name', e.target.value)}
                                            placeholder="e.g. Northstar Client Studio"
                                            className="flex-1 min-h-[38px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary"
                                        />
                                        <button
                                            type="submit"
                                            disabled={agencyForm.processing}
                                            className="min-h-[38px] px-4 rounded-lg bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[12.5px] font-semibold hover:bg-app-accent-hover disabled:opacity-50 shrink-0"
                                        >
                                            Create workspace
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <div className="rounded-lg border border-dashed border-app-border bg-app-elevated/40 p-3.5 font-body text-[12.5px] text-app-secondary">
                                    Dedicated agency workspaces and multi-member collaboration are unlocked on the <strong>Agency Workspace</strong> plan.
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-app-border">
                        <p className="font-mono text-[10.5px] uppercase tracking-wider text-app-muted">Workspace Members</p>
                        {canAddMembers && (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    memberForm.post(route('billing.members.store'), {
                                        onSuccess: () => memberForm.reset('email'),
                                    });
                                }}
                                className="flex flex-col sm:flex-row gap-2"
                            >
                                <input
                                    type="email"
                                    required
                                    aria-label="Teammate email"
                                    value={memberForm.data.email}
                                    onChange={(e) => memberForm.setData('email', e.target.value)}
                                    placeholder="teammate@agency.com (existing KREVIORA user)"
                                    className="flex-1 min-h-[38px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary"
                                />
                                <select
                                    aria-label="Member role"
                                    value={memberForm.data.role}
                                    onChange={(e) => memberForm.setData('role', e.target.value)}
                                    className="min-h-[38px] rounded-lg border border-app-border bg-app-surface px-3 font-label text-[12.5px] text-app-primary"
                                >
                                    <option value="editor">Editor</option>
                                    <option value="admin">Admin</option>
                                    <option value="viewer">Viewer</option>
                                </select>
                                <button
                                    type="submit"
                                    disabled={memberForm.processing}
                                    className="min-h-[38px] px-4 rounded-lg bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[12.5px] font-semibold hover:bg-app-accent-hover disabled:opacity-50"
                                >
                                    Add member
                                </button>
                            </form>
                        )}

                        <ul className="divide-y divide-app-border rounded-lg border border-app-border">
                            {members.map((member) => (
                                <li key={member.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="font-label text-[13px] font-semibold text-app-primary truncate">
                                            {member.name} {member.is_self && <span className="text-app-muted font-normal">(You)</span>}
                                        </p>
                                        <p className="font-body text-[12px] text-app-secondary truncate">{member.email}</p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        {workspace.is_owner && member.role !== 'owner' ? (
                                            <select
                                                aria-label={`Role for ${member.name}`}
                                                value={member.role}
                                                onChange={(e) =>
                                                    router.patch(route('billing.members.update', member.id), { role: e.target.value })
                                                }
                                                className="min-h-[34px] rounded-md border border-app-border bg-app-surface px-2.5 font-mono text-[11.5px] text-app-primary"
                                            >
                                                <option value="admin">admin</option>
                                                <option value="editor">editor</option>
                                                <option value="viewer">viewer</option>
                                            </select>
                                        ) : (
                                            <span className="rounded-full border border-app-border bg-app-elevated px-2.5 py-0.5 font-mono text-[11px] text-app-secondary capitalize">
                                                {member.role}
                                            </span>
                                        )}
                                        {workspace.can_manage && member.role !== 'owner' && (
                                            <button
                                                type="button"
                                                onClick={() => setConfirmRemoveMember(member)}
                                                className="px-2.5 py-1 rounded-md border border-app-border text-app-secondary hover:text-error hover:border-error/30 font-label text-[12px]"
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* 6. 3-Tab History (Credit Ledger | Usage History | Payment History) */}
                <section className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Billing history">
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeTab === 'ledger'}
                                onClick={() => setActiveTab('ledger')}
                                className={`px-3.5 py-2 rounded-lg font-label text-[13px] font-semibold transition-colors ${
                                    activeTab === 'ledger'
                                        ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy'
                                        : 'bg-app-elevated text-app-secondary hover:text-app-primary'
                                }`}
                            >
                                Credit ledger ({txList.length})
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeTab === 'usage'}
                                onClick={() => setActiveTab('usage')}
                                className={`px-3.5 py-2 rounded-lg font-label text-[13px] font-semibold transition-colors ${
                                    activeTab === 'usage'
                                        ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy'
                                        : 'bg-app-elevated text-app-secondary hover:text-app-primary'
                                }`}
                            >
                                Usage history ({usageList.length})
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeTab === 'payments'}
                                onClick={() => {
                                    setActiveTab('payments');
                                    refreshPayments();
                                }}
                                className={`px-3.5 py-2 rounded-lg font-label text-[13px] font-semibold transition-colors ${
                                    activeTab === 'payments'
                                        ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy'
                                        : 'bg-app-elevated text-app-secondary hover:text-app-primary'
                                }`}
                            >
                                Payment history ({paymentList.length})
                            </button>
                        </div>

                        {activeTab === 'ledger' && (
                            <select
                                aria-label="Filter credit transactions"
                                value={txFilter}
                                onChange={(e) => loadFilteredTransactions(e.target.value)}
                                className="min-h-[36px] rounded-lg border border-app-border bg-app-surface px-3 font-label text-[12.5px] text-app-primary"
                            >
                                <option value="all">All events</option>
                                <option value="grant">Grants</option>
                                <option value="reserve">Reservations</option>
                                <option value="settle">Settlements</option>
                                <option value="release">Refunds</option>
                                <option value="expire">Expired</option>
                            </select>
                        )}
                        {activeTab === 'usage' && (
                            <select
                                aria-label="Filter usage records"
                                value={usageFilter}
                                onChange={(e) => loadFilteredUsage(e.target.value)}
                                className="min-h-[36px] rounded-lg border border-app-border bg-app-surface px-3 font-label text-[12.5px] text-app-primary"
                            >
                                <option value="all">All statuses</option>
                                <option value="succeeded">Succeeded</option>
                                <option value="reserved">In progress</option>
                                <option value="failed">Refunded / failed</option>
                            </select>
                        )}
                    </div>

                    {loadingFeed ? (
                        <div className="py-8 text-center font-body text-[13px] text-app-secondary">Loading records…</div>
                    ) : activeTab === 'ledger' ? (
                        txList.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-app-border py-8 px-4 text-center font-body text-[13px] text-app-secondary">
                                No credit transactions recorded for this filter yet.
                            </div>
                        ) : (
                            <>
                                <ul className="sm:hidden space-y-2.5">
                                    {txList.map((tx) => {
                                        const badge = TX_BADGE[tx.type] || { label: tx.type, cls: 'bg-app-elevated text-app-secondary border-app-border' };
                                        return (
                                            <li key={`mob-${tx.id}`} className="rounded-lg border border-app-border bg-app-elevated/40 p-3.5 space-y-2">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className={`inline-block rounded-full border px-2 py-0.5 font-label text-[11px] font-medium ${badge.cls}`}>{badge.label}</span>
                                                    <span className={`font-mono text-[13px] font-semibold tabular-nums ${tx.amount > 0 ? 'text-app-success' : tx.amount < 0 ? 'text-app-primary' : 'text-app-muted'}`}>
                                                        {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                                                    </span>
                                                </div>
                                                <p className="font-body text-[12.5px] text-app-primary">{tx.description}</p>
                                                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-app-muted">
                                                    <span>{tx.created_at_label || '—'}</span>
                                                    <span className="tabular-nums">Balance: {tx.balance_after}</span>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                                <div className="hidden sm:block overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-app-border font-mono text-[10.5px] uppercase tracking-wider text-app-muted">
                                                <th className="py-2.5 pr-4">When</th>
                                                <th className="py-2.5 pr-4">Event</th>
                                                <th className="py-2.5 pr-4">Description</th>
                                                <th className="py-2.5 pr-4 text-right">Change</th>
                                                <th className="py-2.5 text-right">Balance After</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-app-border text-[13px]">
                                            {txList.map((tx) => {
                                                const badge = TX_BADGE[tx.type] || { label: tx.type, cls: 'bg-app-elevated text-app-secondary border-app-border' };
                                                return (
                                                    <tr key={tx.id}>
                                                        <td className="py-3 pr-4 font-mono text-[11.5px] text-app-muted whitespace-nowrap">{tx.created_at_label || '—'}</td>
                                                        <td className="py-3 pr-4 whitespace-nowrap"><span className={`inline-block rounded-full border px-2 py-0.5 font-label text-[11px] font-medium ${badge.cls}`}>{badge.label}</span></td>
                                                        <td className="py-3 pr-4 font-body text-app-primary">{tx.description}</td>
                                                        <td className={`py-3 pr-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${tx.amount > 0 ? 'text-app-success' : tx.amount < 0 ? 'text-app-primary' : 'text-app-muted'}`}>
                                                            {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                                                        </td>
                                                        <td className="py-3 text-right font-mono text-app-secondary tabular-nums whitespace-nowrap">{tx.balance_after}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )
                    ) : activeTab === 'usage' ? (
                        usageList.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-app-border py-8 px-4 text-center font-body text-[13px] text-app-secondary">
                                No metered AI usage events recorded yet.
                            </div>
                        ) : (
                            <>
                                <ul className="sm:hidden space-y-2.5">
                                    {usageList.map((u) => {
                                        const badge = USAGE_BADGE[u.status] || { label: u.status, cls: 'bg-app-elevated text-app-secondary border-app-border' };
                                        return (
                                            <li key={`mob-u-${u.id}`} className="rounded-lg border border-app-border bg-app-elevated/40 p-3.5 space-y-2">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className={`inline-block rounded-full border px-2 py-0.5 font-label text-[11px] font-medium ${badge.cls}`}>{badge.label}</span>
                                                    <span className="font-mono text-[13px] font-semibold text-app-primary tabular-nums">{u.credits_charged} credits</span>
                                                </div>
                                                <p className="font-label text-[13px] text-app-primary capitalize">{u.operation_type.replace(/_/g, ' ')}</p>
                                                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-app-muted">
                                                    <span className="truncate">{u.project_name || '—'}</span>
                                                    <span className="shrink-0">{u.created_at_label || '—'}</span>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                                <div className="hidden sm:block overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-app-border font-mono text-[10.5px] uppercase tracking-wider text-app-muted">
                                                <th className="py-2.5 pr-4">When</th>
                                                <th className="py-2.5 pr-4">Operation</th>
                                                <th className="py-2.5 pr-4">Project</th>
                                                <th className="py-2.5 pr-4">Status</th>
                                                <th className="py-2.5 text-right">Credits</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-app-border text-[13px]">
                                            {usageList.map((u) => {
                                                const badge = USAGE_BADGE[u.status] || { label: u.status, cls: 'bg-app-elevated text-app-secondary border-app-border' };
                                                return (
                                                    <tr key={u.id}>
                                                        <td className="py-3 pr-4 font-mono text-[11.5px] text-app-muted whitespace-nowrap">{u.created_at_label || '—'}</td>
                                                        <td className="py-3 pr-4 font-label text-app-primary capitalize">{u.operation_type.replace(/_/g, ' ')}</td>
                                                        <td className="py-3 pr-4 font-body text-app-secondary">{u.project_name || '—'}</td>
                                                        <td className="py-3 pr-4 whitespace-nowrap"><span className={`inline-block rounded-full border px-2 py-0.5 font-label text-[11px] font-medium ${badge.cls}`}>{badge.label}</span></td>
                                                        <td className="py-3 text-right font-mono font-semibold text-app-primary tabular-nums whitespace-nowrap">{u.credits_charged}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )
                    ) : paymentList.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-app-border py-8 px-4 text-center font-body text-[13px] text-app-secondary">
                            No payment transactions recorded yet. No GST invoices are issued until tax registration and live Razorpay billing are enabled.
                        </div>
                    ) : (
                        <>
                            <ul className="sm:hidden space-y-2.5">
                                {paymentList.map((p) => {
                                    const badge = PAYMENT_BADGE[p.status] || { label: p.status, cls: 'bg-app-elevated text-app-secondary border-app-border' };
                                    return (
                                        <li key={`mob-p-${p.id}`} className="rounded-lg border border-app-border bg-app-elevated/40 p-3.5 space-y-2">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className={`inline-block rounded-full border px-2 py-0.5 font-label text-[11px] font-medium ${badge.cls}`}>{badge.label}</span>
                                                <span className="font-mono text-[13px] font-semibold text-app-primary tabular-nums">{formatInrPaise(p.amount_paise)}</span>
                                            </div>
                                            <p className="font-label text-[13px] text-app-primary">{p.item_name}</p>
                                            <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-app-muted">
                                                <span>{p.created_at_label || '—'}</span>
                                                <span>{p.provider_ref || p.provider_mode}</span>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                            <div className="hidden sm:block overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-app-border font-mono text-[10.5px] uppercase tracking-wider text-app-muted">
                                            <th className="py-2.5 pr-4">Date</th>
                                            <th className="py-2.5 pr-4">Item</th>
                                            <th className="py-2.5 pr-4">Ref</th>
                                            <th className="py-2.5 pr-4">Status</th>
                                            <th className="py-2.5 text-right">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-app-border text-[13px]">
                                        {paymentList.map((p) => {
                                            const badge = PAYMENT_BADGE[p.status] || { label: p.status, cls: 'bg-app-elevated text-app-secondary border-app-border' };
                                            return (
                                                <tr key={p.id}>
                                                    <td className="py-3 pr-4 font-mono text-[11.5px] text-app-muted whitespace-nowrap">{p.created_at_label || '—'}</td>
                                                    <td className="py-3 pr-4 font-body text-app-primary">
                                                        {p.item_name}
                                                        {p.billing_interval ? ` (${p.billing_interval})` : ''}
                                                    </td>
                                                    <td className="py-3 pr-4 font-mono text-[11.5px] text-app-secondary whitespace-nowrap">
                                                        {p.provider_ref || '—'}
                                                    </td>
                                                    <td className="py-3 pr-4 whitespace-nowrap">
                                                        <span className={`inline-block rounded-full border px-2 py-0.5 font-label text-[11px] font-medium ${badge.cls}`}>{badge.label}</span>
                                                    </td>
                                                    <td className="py-3 text-right font-mono font-semibold text-app-primary tabular-nums whitespace-nowrap">
                                                        {formatInrPaise(p.amount_paise)}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </section>
            </div>

            {/* Cancel Subscription Modal */}
            <Modal show={confirmCancelOpen} onClose={() => setConfirmCancelOpen(false)} maxWidth="md">
                <div className="p-6 space-y-4 bg-app-surface text-app-primary">
                    <h3 className="font-title text-[17px] font-semibold">Schedule subscription cancellation?</h3>
                    <p className="font-body text-[13px] text-app-secondary">
                        Your workspace will keep access through <strong>{subscription.current_period_end_label || 'the end of this cycle'}</strong>, after which it will stop renewing. Existing projects and sites are preserved.
                    </p>
                    <div className="flex justify-end gap-2.5 pt-2">
                        <button type="button" onClick={() => setConfirmCancelOpen(false)} className="min-h-[38px] px-4 rounded-lg border border-app-border font-label text-[13px] font-medium text-app-primary">Keep active</button>
                        <button type="button" disabled={busyAction} onClick={handleCancelSubscription} className="min-h-[38px] px-4 rounded-lg bg-error text-white font-label text-[13px] font-semibold disabled:opacity-50">Confirm cancellation</button>
                    </div>
                </div>
            </Modal>

            {/* Schedule Downgrade Modal */}
            <Modal show={Boolean(confirmDowngrade)} onClose={() => setConfirmDowngrade(null)} maxWidth="md">
                <div className="p-6 space-y-4 bg-app-surface text-app-primary">
                    <h3 className="font-title text-[17px] font-semibold">Schedule downgrade to {confirmDowngrade?.name}?</h3>
                    <p className="font-body text-[13px] text-app-secondary">
                        This change takes effect on <strong>{subscription.current_period_end_label || 'your next renewal date'}</strong>. Existing projects, domains, published sites, and members will never be deleted.
                    </p>
                    <div className="flex justify-end gap-2.5 pt-2">
                        <button type="button" onClick={() => setConfirmDowngrade(null)} className="min-h-[38px] px-4 rounded-lg border border-app-border font-label text-[13px] font-medium text-app-primary">Cancel</button>
                        <button type="button" disabled={busyAction} onClick={handleScheduleDowngrade} className="min-h-[38px] px-4 rounded-lg bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[13px] font-semibold disabled:opacity-50">Confirm downgrade</button>
                    </div>
                </div>
            </Modal>

            {/* Remove Member Modal */}
            <Modal show={Boolean(confirmRemoveMember)} onClose={() => setConfirmRemoveMember(null)} maxWidth="md">
                <div className="p-6 space-y-4 bg-app-surface text-app-primary">
                    <h3 className="font-title text-[17px] font-semibold">Remove workspace member?</h3>
                    <p className="font-body text-[13px] text-app-secondary">
                        <strong>{confirmRemoveMember?.name}</strong> ({confirmRemoveMember?.email}) will immediately lose access to projects and billing in <strong>{workspace.name}</strong>.
                    </p>
                    <div className="flex justify-end gap-2.5 pt-2">
                        <button type="button" onClick={() => setConfirmRemoveMember(null)} className="min-h-[38px] px-4 rounded-lg border border-app-border font-label text-[13px] font-medium text-app-primary">Cancel</button>
                        <button type="button" disabled={busyAction} onClick={handleRemoveMember} className="min-h-[38px] px-4 rounded-lg bg-error text-white font-label text-[13px] font-semibold disabled:opacity-50">Remove member</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
