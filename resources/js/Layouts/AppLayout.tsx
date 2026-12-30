import React, { PropsWithChildren, useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import ThemeSwitcher from '@/Components/ThemeSwitcher';

interface AppLayoutProps {
    title?: string;
    breadcrumb?: string;
    projectCount?: number;
    conflictCount?: number;
}

function getInitials(name?: string): string {
    if (!name || !name.trim()) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AppLayout({
    children,
    title = 'Dashboard',
    breadcrumb = 'Overview',
    projectCount = 0,
    conflictCount = 0,
}: PropsWithChildren<AppLayoutProps>) {
    const { auth, billing } = usePage().props as {
        auth?: { user?: { name?: string; email?: string } };
        billing?: {
            workspace?: { id: number; name: string; type: string; role: string };
            plan?: { code: string; name: string } | null;
            credits?: { available: number; reserved: number; monthly_allowance: number | null };
        } | null;
    };
    const user = auth?.user || { name: 'User', email: '' };
    const initials = getInitials(user.name);
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [isNavigating, setIsNavigating] = useState(false);

    const isDashboard = Boolean(route().current('dashboard'));
    const isCreate = Boolean(route().current('projects.create'));
    const isBilling = Boolean(route().current('billing.index'));
    const isSettings = Boolean(route().current('profile.edit'));

    useEffect(() => {
        const stopStart = router.on('start', () => setIsNavigating(true));
        const stopFinish = router.on('finish', () => setIsNavigating(false));
        return () => {
            stopStart();
            stopFinish();
        };
    }, []);

    useEffect(() => {
        if (!mobileDrawerOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMobileDrawerOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileDrawerOpen]);

    // Real, supported routes and in-dashboard sections only.
    const workspaceNav = [
        {
            name: 'Dashboard',
            href: route('dashboard'),
            icon: 'dashboard',
            active: isDashboard,
            count: null as number | null,
        },
        {
            name: 'My Websites',
            href: isDashboard ? '#websites' : `${route('dashboard')}#websites`,
            icon: 'web',
            active: false,
            count: projectCount > 0 ? projectCount : null,
        },
        {
            name: 'Templates',
            href: isDashboard ? '#templates' : `${route('dashboard')}#templates`,
            icon: 'palette',
            active: false,
            count: 7,
        },
    ];

    const accountNav = [
        {
            name: 'Create website',
            href: route('projects.create'),
            icon: 'add_box',
            active: isCreate,
        },
        {
            name: 'Billing & Usage',
            href: route('billing.index'),
            icon: 'credit_card',
            active: isBilling,
            count: typeof billing?.credits?.available === 'number' ? billing.credits.available : null,
        },
        {
            name: 'Settings',
            href: route('profile.edit'),
            icon: 'settings',
            active: isSettings,
        },
    ];

    // Non-.bg-white class so Midnight Pro's global `.bg-white` dark-surface rule cannot dim the logo plate.
    const logoPlateClass =
        '[[data-theme=midnight-pro]_&]:bg-[#FFFFFF] [[data-theme=midnight-pro]_&]:rounded-md [[data-theme=midnight-pro]_&]:px-2 [[data-theme=midnight-pro]_&]:py-1';

    const renderNavLink = (
        item: { name: string; href: string; icon: string; active: boolean; count?: number | null },
        onClick?: () => void
    ) => {
        const isHash = item.href.startsWith('#') || item.href.includes('#');
        const sharedClass = `group relative flex items-center gap-3 px-3.5 py-2.5 min-h-[40px] rounded-md font-label text-[13.5px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50 ${
            item.active
                ? 'bg-app-accent-light text-app-primary font-semibold'
                : 'text-app-secondary hover:bg-app-elevated hover:text-app-primary font-medium'
        }`;

        const inner = (
            <>
                {item.active && (
                    <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-teal"
                    />
                )}
                <span
                    className={`material-symbols-outlined text-[19px] shrink-0 transition-colors ${
                        item.active
                            ? 'text-teal-ink [[data-theme=midnight-pro]_&]:text-teal'
                            : 'text-app-muted group-hover:text-app-primary'
                    }`}
                    aria-hidden="true"
                >
                    {item.icon}
                </span>
                <span className="truncate">{item.name}</span>
                {typeof item.count === 'number' && (
                    <span
                        className={`ml-auto rounded-full px-2 py-0.5 font-mono text-[10.5px] tabular-nums border ${
                            item.active
                                ? 'bg-app-surface border-teal/30 text-teal-ink [[data-theme=midnight-pro]_&]:text-teal'
                                : 'bg-app-surface border-app-border text-app-secondary'
                        }`}
                    >
                        {item.count}
                    </span>
                )}
            </>
        );

        return isHash ? (
            <a key={item.name} href={item.href} onClick={onClick} className={sharedClass}>
                {inner}
            </a>
        ) : (
            <Link key={item.name} href={item.href} onClick={onClick} className={sharedClass}>
                {inner}
            </Link>
        );
    };

    return (
        <div className="min-h-screen bg-app-bg font-body text-app-primary antialiased flex">
            {/* Subtle top loading bar during Inertia transitions */}
            {isNavigating && (
                <div
                    role="progressbar"
                    aria-label="Loading page"
                    className="fixed top-0 inset-x-0 z-[60] h-[2px] bg-app-border overflow-hidden"
                >
                    <div className="h-full w-1/3 bg-teal animate-pulse rounded-full" />
                </div>
            )}

            {/* Desktop Persistent Left Sidebar (252px) */}
            <aside className="fixed inset-y-0 left-0 z-30 hidden lg:flex w-[252px] shrink-0 flex-col justify-between border-r border-app-border bg-app-surface px-5 py-6">
                <div className="flex flex-col gap-7 min-h-0">
                    <Link
                        href={route('dashboard')}
                        className="inline-flex items-center px-2 self-start rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                        aria-label="KREVIORA Dashboard"
                    >
                        <span className={`inline-flex items-center ${logoPlateClass}`}>
                            <img
                                src="/images/kreviora-logo.png"
                                alt="KREVIORA"
                                className="h-[24px] w-auto object-contain"
                            />
                        </span>
                    </Link>

                    <div className="flex flex-col gap-6">
                        <nav aria-label="Workspace navigation" className="flex flex-col gap-1">
                            <p className="px-3.5 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-app-muted">
                                Workspace
                            </p>
                            {workspaceNav.map((item) => renderNavLink(item))}
                        </nav>

                        <nav aria-label="Account navigation" className="flex flex-col gap-1">
                            <p className="px-3.5 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-app-muted">
                                Manage
                            </p>
                            {accountNav.map((item) => renderNavLink(item))}
                        </nav>
                    </div>
                </div>

                {/* Account Footer */}
                <div className="border-t border-app-border pt-4 flex flex-col gap-3">
                    <Link
                        href={route('profile.edit')}
                        className="flex items-center gap-3 rounded-md p-1.5 -mx-1.5 hover:bg-app-elevated transition-colors min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                    >
                        <span className="w-9 h-9 rounded-full bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy flex items-center justify-center font-label text-[12px] font-semibold shrink-0">
                            {initials}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="font-label text-[13px] font-semibold text-app-primary truncate">
                                {user.name}
                            </p>
                            <p className="font-body text-[12px] text-app-secondary truncate">
                                {user.email || 'Account'}
                            </p>
                        </div>
                    </Link>

                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-app-border text-app-secondary hover:text-error hover:border-error/30 hover:bg-error-container/30 font-label text-[12.5px] font-medium transition-colors w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                    >
                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">logout</span>
                        <span>Log out</span>
                    </Link>
                </div>
            </aside>

            {/* Mobile / Tablet Slide-Over Drawer */}
            {mobileDrawerOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-deep-navy/50 backdrop-blur-[1px]"
                        onClick={() => setMobileDrawerOpen(false)}
                        aria-hidden="true"
                    />
                    <aside
                        role="dialog"
                        aria-modal="true"
                        aria-label="Workspace navigation drawer"
                        className="relative z-10 w-[276px] max-w-[85vw] bg-app-surface border-r border-app-border flex flex-col justify-between p-5 shadow-2xl"
                    >
                        <div className="flex flex-col gap-6">
                            <div className="flex items-center justify-between gap-2">
                                <Link
                                    href={route('dashboard')}
                                    onClick={() => setMobileDrawerOpen(false)}
                                    className="inline-flex items-center"
                                    aria-label="KREVIORA Dashboard"
                                >
                                    <span className={`inline-flex items-center ${logoPlateClass}`}>
                                        <img
                                            src="/images/kreviora-logo.png"
                                            alt="KREVIORA"
                                            className="h-[22px] w-auto object-contain"
                                        />
                                    </span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setMobileDrawerOpen(false)}
                                    aria-label="Close navigation"
                                    className="w-9 h-9 rounded-md border border-app-border flex items-center justify-center text-app-primary hover:bg-app-elevated"
                                >
                                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
                                </button>
                            </div>

                            <nav aria-label="Mobile workspace navigation" className="flex flex-col gap-1">
                                <p className="px-3.5 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-app-muted">
                                    Workspace
                                </p>
                                {workspaceNav.map((item) =>
                                    renderNavLink(item, () => setMobileDrawerOpen(false))
                                )}
                                <p className="px-3.5 pt-4 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-app-muted">
                                    Manage
                                </p>
                                {accountNav.map((item) =>
                                    renderNavLink(item, () => setMobileDrawerOpen(false))
                                )}
                            </nav>

                            <div className="pt-4 border-t border-app-border">
                                <p className="font-mono text-[10px] uppercase tracking-wider text-app-muted mb-2 px-1">
                                    Appearance
                                </p>
                                <ThemeSwitcher align="left" showLabelOnMobile />
                            </div>
                        </div>

                        <div className="border-t border-app-border pt-4 flex flex-col gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <span className="w-9 h-9 rounded-full bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy flex items-center justify-center font-label text-[12px] font-semibold shrink-0">
                                    {initials}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="font-label text-[13px] font-semibold text-app-primary truncate">{user.name}</p>
                                    <p className="font-body text-[12px] text-app-secondary truncate">{user.email || 'Account'}</p>
                                </div>
                            </div>
                            <Link
                                href={route('logout')}
                                method="post"
                                as="button"
                                className="flex items-center justify-center gap-2 px-3 py-2.5 min-h-[42px] rounded-md border border-app-border text-app-secondary hover:text-error hover:border-error/30 font-label text-[13px] font-medium transition-colors w-full"
                            >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
                                <span>Log out</span>
                            </Link>
                        </div>
                    </aside>
                </div>
            )}

            {/* Main Content Shell */}
            <div className="flex-1 flex flex-col min-w-0 lg:ml-[252px]">
                {/* Mobile / Tablet Sticky Header (60px) */}
                <header className="sticky top-0 z-30 lg:hidden bg-app-surface border-b border-app-border px-4 h-[60px] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <button
                            type="button"
                            onClick={() => setMobileDrawerOpen(true)}
                            aria-label="Open navigation"
                            className="w-9 h-9 rounded-md border border-app-border flex items-center justify-center text-app-primary shrink-0 hover:bg-app-elevated transition-colors"
                        >
                            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">menu</span>
                        </button>
                        <Link href={route('dashboard')} aria-label="KREVIORA Dashboard" className="inline-flex items-center shrink-0">
                            <span className={`inline-flex items-center ${logoPlateClass}`}>
                                <img
                                    src="/images/kreviora-logo.png"
                                    alt="KREVIORA"
                                    className="h-5 w-auto object-contain"
                                />
                            </span>
                        </Link>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {conflictCount > 0 && (
                            <a
                                href={isDashboard ? '#websites' : `${route('dashboard')}#websites`}
                                aria-label={`${conflictCount} fact conflicts need review`}
                                className="inline-flex items-center gap-1 rounded-full border border-app-warning/30 bg-app-warning-bg px-2 py-1 font-mono text-[11px] font-medium text-app-warning"
                            >
                                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">warning</span>
                                {conflictCount}
                            </a>
                        )}
                        <Link
                            href={route('profile.edit')}
                            aria-label="Account settings"
                            className="w-8 h-8 rounded-full bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy flex items-center justify-center font-label text-[12px] font-semibold"
                        >
                            {initials}
                        </Link>
                    </div>
                </header>

                {/* Desktop Header Bar (72px) */}
                <header className="sticky top-0 z-20 hidden lg:flex h-[72px] shrink-0 items-center justify-between gap-6 border-b border-app-border bg-app-surface px-10">
                    <div className="flex items-center gap-3 min-w-0">
                        <h1 className="font-headline text-[19px] leading-[26px] tracking-[-0.015em] font-semibold text-app-primary truncate">
                            {isDashboard ? 'Workspace Overview' : title}
                        </h1>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded border border-app-border bg-app-elevated text-app-secondary truncate">
                            {isDashboard ? 'Dashboard' : breadcrumb}
                        </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        {conflictCount > 0 && (
                            <a
                                href={isDashboard ? '#websites' : `${route('dashboard')}#websites`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-app-warning/30 bg-app-warning-bg px-3 py-1 font-label text-[12px] font-medium text-app-warning hover:opacity-90 transition-opacity"
                            >
                                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">warning</span>
                                <span>
                                    {conflictCount} {conflictCount === 1 ? 'conflict' : 'conflicts'}
                                </span>
                            </a>
                        )}
                        <ThemeSwitcher />
                        <Link
                            href={route('projects.create')}
                            className="inline-flex items-center justify-center gap-2 px-5 py-2 min-h-[40px] rounded-md bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[13.5px] font-medium hover:bg-app-accent-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                        >
                            <span className="material-symbols-outlined text-[18px] text-mint [[data-theme=midnight-pro]_&]:text-deep-navy" aria-hidden="true">add</span>
                            <span>Create website</span>
                        </Link>
                    </div>
                </header>

                {/* Main Scrollable Workspace */}
                <main className="flex-1 w-full max-w-[1220px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-9">
                    {children}
                </main>
            </div>
        </div>
    );
}
