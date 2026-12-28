import React, { FormEventHandler, useEffect, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { usePrefersReducedMotion } from '@/Components/Marketing/motionHooks';

const FOCUSED_AUTH_PREVIEW = {
    name: 'Alder & Finch Studio',
    industry: 'Architecture & Interior Practice',
    slug: 'alder-finch.kreviora.site',
    theme: 'elegant-premium',
    image: '/images/examples/alder-finch-studio.png',
    caption: 'Structured from an annual practice profile and project dossier.',
};

export type AuthMode = 'login' | 'register';

interface AuthSplitShellProps {
    initialMode: AuthMode;
    status?: string;
    canResetPassword?: boolean;
}

export default function AuthSplitShell({
    initialMode,
    status,
    canResetPassword = true,
}: AuthSplitShellProps) {
    const [mode, setMode] = useState<AuthMode>(initialMode);
    const [showLoginPassword, setShowLoginPassword] = useState(false);
    const [showRegisterPassword, setShowRegisterPassword] = useState(false);
    const [showRegisterConfirm, setShowRegisterConfirm] = useState(false);
    const reducedMotion = usePrefersReducedMotion();

    const loginForm = useForm({
        email: '',
        password: '',
        remember: false as boolean,
    });

    const registerForm = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        setMode(initialMode);
    }, [initialMode]);

    const switchMode = (next: AuthMode) => {
        if (next === mode) return;
        setMode(next);
        if (typeof window !== 'undefined') {
            try {
                const targetUrl = next === 'login' ? route('login') : route('register');
                window.history.replaceState({}, '', targetUrl);
            } catch {
                // Ignore if Ziggy route is unavailable during isolated tests
            }
        }
    };

    const submitLogin: FormEventHandler = (e) => {
        e.preventDefault();
        loginForm.post(route('login'), {
            onFinish: () => loginForm.reset('password'),
        });
    };

    const submitRegister: FormEventHandler = (e) => {
        e.preventDefault();
        registerForm.post(route('register'), {
            onFinish: () => registerForm.reset('password', 'password_confirmation'),
        });
    };

    const isRegister = mode === 'register';

    const workflowSteps = isRegister
        ? [
              { num: '01', label: 'Add your files or URL' },
              { num: '02', label: 'Verify extracted facts' },
              { num: '03', label: 'Generate & customize' },
          ]
        : [
              { num: '01', label: 'Open saved drafts' },
              { num: '02', label: 'Refine theme & sections' },
              { num: '03', label: 'Publish live updates' },
          ];

    return (
        <div className="min-h-screen w-full bg-light-surface text-light-on-surface font-body antialiased overflow-x-hidden">
            <Head title={isRegister ? 'Create Account — KREVIORA' : 'Sign In — KREVIORA'} />

            {/* Desktop Split-Screen with Horizontal Sliding Panels */}
            <div className="relative min-h-screen w-full hidden lg:block overflow-hidden">
                {/* Sliding Visual Showcase Panel (Left in register mode, Right in login mode) */}
                <aside
                    aria-label="KREVIORA website showcase"
                    style={{
                        transform: isRegister ? 'translateX(0%)' : 'translateX(100%)',
                    }}
                    className={`fixed inset-y-0 left-0 w-1/2 z-20 bg-deep-navy text-white kreviora-dark-grid-bg kreviora-dark-atmosphere overflow-y-auto flex flex-col justify-between p-8 xl:px-12 xl:py-9 transition-transform ${
                        reducedMotion ? 'duration-0' : 'duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    }`}
                >
                    {/* Top Brand + Back Link */}
                    <div className="flex items-center justify-between gap-4">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-3 rounded-md bg-white px-3.5 py-2 shadow-sm transition-transform hover:scale-[1.02]"
                            aria-label="KREVIORA Home"
                        >
                            <img
                                src="/images/kreviora-logo.png"
                                alt="KREVIORA"
                                className="h-[22px] w-auto object-contain"
                            />
                        </Link>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 text-label-md font-label text-slate-300 hover:text-white transition-colors"
                        >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
                            Back to homepage
                        </Link>
                    </div>

                    {/* Center Dynamic Copy + Layered Mode-Synced 3-Card Depth Stack */}
                    <div className="my-auto py-4 flex flex-col gap-6 max-w-xl mx-auto w-full">
                        <div className="space-y-2.5">
                            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-teal/30 bg-teal/10 font-label text-label-sm font-medium text-mint">
                                <span className="kreviora-pulse-dot w-1.5 h-1.5 rounded-full bg-teal" aria-hidden="true" />
                                {isRegister ? 'Creative workspace' : 'Welcome back'}
                            </span>
                            <h2 className="font-display text-[28px] xl:text-[34px] font-bold leading-[1.14] tracking-[-0.025em] text-white transition-all duration-300">
                                {isRegister
                                    ? 'Turn real business materials into a distinctive website.'
                                    : 'Pick up right where your websites left off.'}
                            </h2>
                            <p className="font-body text-body-md text-slate-300 leading-relaxed max-w-[46ch]">
                                {isRegister
                                    ? 'Every generated website receives a tailored theme, layout blueprint, and verified business copy—never a one-size-fits-all template.'
                                    : 'Return to your grounded facts, edit sections visually, customize customer themes, and publish whenever you are ready.'}
                            </p>
                        </div>

                        {/* Restored 3-Plane Layered Tilt Stack (Mode-Coordinated Motion, No Gallery Repeats, Zero Subtitle Overlap) */}
                        <div className="relative h-[340px] xl:h-[360px] w-full select-none mt-2">
                            {/* Back-Left Tilted UI Layer: Fact Verification Card */}
                            <div
                                style={{
                                    transform: isRegister
                                        ? 'translate3d(-6px, 0px, 0) rotate(-4.5deg)'
                                        : 'translate3d(14px, 6px, 0) rotate(3.5deg)',
                                }}
                                className={`absolute top-0 left-0 w-[50%] z-0 transition-transform ${
                                    reducedMotion ? 'duration-0' : 'duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
                                }`}
                                aria-hidden="true"
                            >
                                <div className="kreviora-float-c rounded-lg border border-white/25 bg-white/95 p-3 text-deep-navy shadow-[0_20px_44px_-14px_rgba(0,0,0,0.55)] space-y-2">
                                    <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                                        <span className="font-mono text-[10px] uppercase tracking-wider text-teal-ink font-medium">Fact Review</span>
                                        <span className="material-symbols-outlined text-[14px] text-success">verified</span>
                                    </div>
                                    <div className="space-y-1.5">
                                        <div className="h-1.5 w-4/5 rounded-sm bg-slate-200" />
                                        <div className="h-1.5 w-3/5 rounded-sm bg-teal/35" />
                                    </div>
                                </div>
                            </div>

                            {/* Back-Right Tilted UI Layer: Creative Blueprint Card */}
                            <div
                                style={{
                                    transform: isRegister
                                        ? 'translate3d(8px, 6px, 0) rotate(4deg)'
                                        : 'translate3d(-10px, 0px, 0) rotate(-4deg)',
                                }}
                                className={`absolute top-1 right-0 w-[48%] z-0 transition-transform ${
                                    reducedMotion ? 'duration-0' : 'duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
                                }`}
                                aria-hidden="true"
                            >
                                <div className="kreviora-float-b rounded-lg border border-teal/40 bg-slate-900/95 p-3 text-white shadow-[0_20px_44px_-14px_rgba(0,0,0,0.6)] space-y-2">
                                    <div className="flex items-center justify-between border-b border-white/15 pb-1.5">
                                        <span className="font-mono text-[10px] uppercase tracking-wider text-mint">Blueprint</span>
                                        <span className="font-mono text-[9px] text-slate-300">7 themes</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="w-3.5 h-3.5 rounded-full bg-white/90 border border-white/25" />
                                        <span className="w-3.5 h-3.5 rounded-full bg-teal border border-white/25" />
                                        <span className="w-3.5 h-3.5 rounded-full bg-mint border border-white/25" />
                                        <span className="h-1.5 flex-1 rounded-sm bg-white/20 ml-1" />
                                    </div>
                                </div>
                            </div>

                            {/* Foreground Dominant Focal Preview (strictly bounded below back cards & subtitle) */}
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[80%] max-w-[440px] z-10">
                                <div
                                    style={{
                                        transform: isRegister
                                            ? 'translate3d(0, 0, 0) scale(1)'
                                            : 'translate3d(0, -4px, 0) scale(1.015)',
                                    }}
                                    className={`rounded-xl overflow-hidden border border-white/25 bg-white shadow-[0_28px_64px_-16px_rgba(0,0,0,0.7)] transition-transform ${
                                        reducedMotion ? 'duration-0' : 'duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-3 px-3.5 py-2 bg-slate-100 border-b border-slate-200 text-deep-navy">
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <span className="w-2 h-2 rounded-full bg-slate-300" />
                                            <span className="w-2 h-2 rounded-full bg-slate-300" />
                                            <span className="w-2 h-2 rounded-full bg-slate-300" />
                                        </div>
                                        <span className="font-mono text-[10px] text-slate-600 truncate">
                                            {FOCUSED_AUTH_PREVIEW.slug}
                                        </span>
                                        <span className="font-mono text-[9px] px-2 py-0.5 rounded bg-teal-tint text-teal-ink border border-teal/30 shrink-0">
                                            {FOCUSED_AUTH_PREVIEW.theme}
                                        </span>
                                    </div>
                                    <div className="h-[190px] xl:h-[205px] w-full overflow-hidden bg-slate-100">
                                        <img
                                            src={FOCUSED_AUTH_PREVIEW.image}
                                            alt={`${FOCUSED_AUTH_PREVIEW.name} — ${FOCUSED_AUTH_PREVIEW.industry} sample preview`}
                                            className="h-full w-full object-cover object-center"
                                        />
                                    </div>
                                    <div className="px-3.5 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-title text-[13px] font-semibold text-deep-navy truncate">
                                                {FOCUSED_AUTH_PREVIEW.name}
                                            </p>
                                            <p className="font-body text-[11px] text-light-on-surface-variant truncate">
                                                {FOCUSED_AUTH_PREVIEW.caption}
                                            </p>
                                        </div>
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-tint border border-teal/30 font-mono text-[10px] text-teal-ink shrink-0">
                                            <span className="kreviora-pulse-dot w-1.5 h-1.5 rounded-full bg-teal" aria-hidden="true" />
                                            Sample
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Workflow Strip */}
                    <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
                        {workflowSteps.map((step) => (
                            <div key={step.num} className="space-y-1">
                                <span className="font-mono text-[11px] text-mint">{step.num}</span>
                                <p className="font-label text-label-md text-slate-200">{step.label}</p>
                            </div>
                        ))}
                    </div>
                </aside>

                {/* Sliding Form Panel (Right in register mode, Left in login mode) */}
                <main
                    style={{
                        transform: isRegister ? 'translateX(100%)' : 'translateX(0%)',
                    }}
                    className={`min-h-screen w-1/2 flex flex-col justify-center bg-light-surface px-12 xl:px-20 py-12 transition-transform ${
                        reducedMotion ? 'duration-0' : 'duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    }`}
                >
                    <div className="w-full max-w-[420px] mx-auto">
                        {/* Segmented Mode Switcher */}
                        <div
                            role="tablist"
                            aria-label="Authentication mode"
                            className="relative grid grid-cols-2 p-1 rounded-lg bg-light-surface-dim border border-light-outline-variant mb-8"
                        >
                            <span
                                aria-hidden="true"
                                style={{
                                    transform: isRegister ? 'translateX(100%)' : 'translateX(0%)',
                                }}
                                className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-md bg-light-surface border border-light-outline-variant shadow-sm transition-transform ${
                                    reducedMotion ? 'duration-0' : 'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                                }`}
                            />
                            <button
                                type="button"
                                role="tab"
                                aria-selected={!isRegister}
                                onClick={() => switchMode('login')}
                                className={`relative z-10 py-2 rounded-md font-label text-label-lg transition-colors ${
                                    !isRegister ? 'text-deep-navy font-semibold' : 'text-light-on-surface-variant hover:text-deep-navy'
                                }`}
                            >
                                Sign in
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={isRegister}
                                onClick={() => switchMode('register')}
                                className={`relative z-10 py-2 rounded-md font-label text-label-lg transition-colors ${
                                    isRegister ? 'text-deep-navy font-semibold' : 'text-light-on-surface-variant hover:text-deep-navy'
                                }`}
                            >
                                Create account
                            </button>
                        </div>

                        {status && !isRegister && (
                            <div className="mb-5 rounded-md border border-success/25 bg-success-container px-4 py-3 text-body-sm text-on-success-container">
                                {status}
                            </div>
                        )}

                        {/* Sliding Forms Track */}
                        <div className="relative overflow-hidden">
                            <div
                                style={{
                                    transform: isRegister ? 'translateX(-50%)' : 'translateX(0%)',
                                }}
                                className={`flex w-[200%] transition-transform ${
                                    reducedMotion ? 'duration-0' : 'duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
                                }`}
                            >
                                {/* Sign In Form */}
                                <div
                                    className="w-1/2 pr-1"
                                    aria-hidden={isRegister}
                                >
                                    <div className="mb-6">
                                        <h1 className="font-display text-headline-lg text-deep-navy tracking-tight">
                                            Sign in
                                        </h1>
                                        <p className="mt-1.5 text-body-md text-light-on-surface-variant">
                                            Access your websites, verified facts, and editor.
                                        </p>
                                    </div>

                                    <form onSubmit={submitLogin} className="space-y-4">
                                        <div>
                                            <label htmlFor="login-email" className="block font-label text-label-md text-deep-navy mb-1.5">
                                                Email address
                                            </label>
                                            <input
                                                id="login-email"
                                                type="email"
                                                name="email"
                                                value={loginForm.data.email}
                                                onChange={(e) => loginForm.setData('email', e.target.value)}
                                                autoComplete="username"
                                                required
                                                tabIndex={isRegister ? -1 : 0}
                                                placeholder="you@company.com"
                                                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25 transition-colors"
                                            />
                                            {loginForm.errors.email && (
                                                <p className="mt-1.5 text-body-sm text-error">{loginForm.errors.email}</p>
                                            )}
                                        </div>

                                        <div>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <label htmlFor="login-password" className="block font-label text-label-md text-deep-navy">
                                                    Password
                                                </label>
                                                {canResetPassword && (
                                                    <Link
                                                        href={route('password.request')}
                                                        tabIndex={isRegister ? -1 : 0}
                                                        className="font-label text-label-md text-teal-ink hover:underline"
                                                    >
                                                        Forgot password?
                                                    </Link>
                                                )}
                                            </div>
                                            <div className="relative">
                                                <input
                                                    id="login-password"
                                                    type={showLoginPassword ? 'text' : 'password'}
                                                    name="password"
                                                    value={loginForm.data.password}
                                                    onChange={(e) => loginForm.setData('password', e.target.value)}
                                                    autoComplete="current-password"
                                                    required
                                                    tabIndex={isRegister ? -1 : 0}
                                                    placeholder="Enter your password"
                                                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 pr-11 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25 transition-colors"
                                                />
                                                <button
                                                    type="button"
                                                    tabIndex={isRegister ? -1 : 0}
                                                    onClick={() => setShowLoginPassword((s) => !s)}
                                                    className="absolute inset-y-0 right-0 flex items-center px-3 text-light-on-surface-variant hover:text-deep-navy"
                                                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                                                >
                                                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                                        {showLoginPassword ? 'visibility_off' : 'visibility'}
                                                    </span>
                                                </button>
                                            </div>
                                            {loginForm.errors.password && (
                                                <p className="mt-1.5 text-body-sm text-error">{loginForm.errors.password}</p>
                                            )}
                                        </div>

                                        <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                name="remember"
                                                checked={loginForm.data.remember}
                                                onChange={(e) => loginForm.setData('remember', e.target.checked)}
                                                tabIndex={isRegister ? -1 : 0}
                                                className="h-4 w-4 rounded border-light-outline text-deep-navy focus:ring-teal/40"
                                            />
                                            <span className="text-body-sm text-light-on-surface-variant">Keep me signed in</span>
                                        </label>

                                        <button
                                            type="submit"
                                            disabled={loginForm.processing}
                                            tabIndex={isRegister ? -1 : 0}
                                            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-deep-navy px-5 py-3 font-label text-label-lg text-white hover:bg-deep-navy/90 focus:outline-none focus:ring-2 focus:ring-teal/40 focus:ring-offset-2 disabled:opacity-60 transition-all"
                                        >
                                            {loginForm.processing ? (
                                                <>
                                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                                    Signing in…
                                                </>
                                            ) : (
                                                <>
                                                    Sign in
                                                    <span className="material-symbols-outlined text-[18px] text-mint" aria-hidden="true">arrow_forward</span>
                                                </>
                                            )}
                                        </button>

                                        <p className="pt-3 text-center text-body-sm text-light-on-surface-variant">
                                            New to KREVIORA?{' '}
                                            <button
                                                type="button"
                                                onClick={() => switchMode('register')}
                                                tabIndex={isRegister ? -1 : 0}
                                                className="font-semibold text-teal-ink hover:underline"
                                            >
                                                Create an account
                                            </button>
                                        </p>
                                    </form>
                                </div>

                                {/* Create Account Form */}
                                <div
                                    className="w-1/2 pl-1"
                                    aria-hidden={!isRegister}
                                >
                                    <div className="mb-6">
                                        <h1 className="font-display text-headline-lg text-deep-navy tracking-tight">
                                            Create account
                                        </h1>
                                        <p className="mt-1.5 text-body-md text-light-on-surface-variant">
                                            Start turning your real business documents into a website.
                                        </p>
                                    </div>

                                    <form onSubmit={submitRegister} className="space-y-4">
                                        <div>
                                            <label htmlFor="register-name" className="block font-label text-label-md text-deep-navy mb-1.5">
                                                Full name
                                            </label>
                                            <input
                                                id="register-name"
                                                type="text"
                                                name="name"
                                                value={registerForm.data.name}
                                                onChange={(e) => registerForm.setData('name', e.target.value)}
                                                autoComplete="name"
                                                required
                                                tabIndex={isRegister ? 0 : -1}
                                                placeholder="Alex Mercer"
                                                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25 transition-colors"
                                            />
                                            {registerForm.errors.name && (
                                                <p className="mt-1.5 text-body-sm text-error">{registerForm.errors.name}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="register-email" className="block font-label text-label-md text-deep-navy mb-1.5">
                                                Email address
                                            </label>
                                            <input
                                                id="register-email"
                                                type="email"
                                                name="email"
                                                value={registerForm.data.email}
                                                onChange={(e) => registerForm.setData('email', e.target.value)}
                                                autoComplete="username"
                                                required
                                                tabIndex={isRegister ? 0 : -1}
                                                placeholder="you@company.com"
                                                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25 transition-colors"
                                            />
                                            {registerForm.errors.email && (
                                                <p className="mt-1.5 text-body-sm text-error">{registerForm.errors.email}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="register-password" className="block font-label text-label-md text-deep-navy mb-1.5">
                                                Password
                                            </label>
                                            <div className="relative">
                                                <input
                                                    id="register-password"
                                                    type={showRegisterPassword ? 'text' : 'password'}
                                                    name="password"
                                                    value={registerForm.data.password}
                                                    onChange={(e) => registerForm.setData('password', e.target.value)}
                                                    autoComplete="new-password"
                                                    required
                                                    tabIndex={isRegister ? 0 : -1}
                                                    placeholder="Create a strong password"
                                                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 pr-11 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25 transition-colors"
                                                />
                                                <button
                                                    type="button"
                                                    tabIndex={isRegister ? 0 : -1}
                                                    onClick={() => setShowRegisterPassword((s) => !s)}
                                                    className="absolute inset-y-0 right-0 flex items-center px-3 text-light-on-surface-variant hover:text-deep-navy"
                                                    aria-label={showRegisterPassword ? 'Hide password' : 'Show password'}
                                                >
                                                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                                        {showRegisterPassword ? 'visibility_off' : 'visibility'}
                                                    </span>
                                                </button>
                                            </div>
                                            {registerForm.errors.password && (
                                                <p className="mt-1.5 text-body-sm text-error">{registerForm.errors.password}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="register-password-confirm" className="block font-label text-label-md text-deep-navy mb-1.5">
                                                Confirm password
                                            </label>
                                            <div className="relative">
                                                <input
                                                    id="register-password-confirm"
                                                    type={showRegisterConfirm ? 'text' : 'password'}
                                                    name="password_confirmation"
                                                    value={registerForm.data.password_confirmation}
                                                    onChange={(e) => registerForm.setData('password_confirmation', e.target.value)}
                                                    autoComplete="new-password"
                                                    required
                                                    tabIndex={isRegister ? 0 : -1}
                                                    placeholder="Repeat your password"
                                                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 pr-11 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25 transition-colors"
                                                />
                                                <button
                                                    type="button"
                                                    tabIndex={isRegister ? 0 : -1}
                                                    onClick={() => setShowRegisterConfirm((s) => !s)}
                                                    className="absolute inset-y-0 right-0 flex items-center px-3 text-light-on-surface-variant hover:text-deep-navy"
                                                    aria-label={showRegisterConfirm ? 'Hide password confirmation' : 'Show password confirmation'}
                                                >
                                                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                                        {showRegisterConfirm ? 'visibility_off' : 'visibility'}
                                                    </span>
                                                </button>
                                            </div>
                                            {registerForm.errors.password_confirmation && (
                                                <p className="mt-1.5 text-body-sm text-error">{registerForm.errors.password_confirmation}</p>
                                            )}
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={registerForm.processing}
                                            tabIndex={isRegister ? 0 : -1}
                                            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-deep-navy px-5 py-3 font-label text-label-lg text-white hover:bg-deep-navy/90 focus:outline-none focus:ring-2 focus:ring-teal/40 focus:ring-offset-2 disabled:opacity-60 transition-all"
                                        >
                                            {registerForm.processing ? (
                                                <>
                                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                                    Creating account…
                                                </>
                                            ) : (
                                                <>
                                                    Create account
                                                    <span className="material-symbols-outlined text-[18px] text-mint" aria-hidden="true">arrow_forward</span>
                                                </>
                                            )}
                                        </button>

                                        <p className="pt-3 text-center text-body-sm text-light-on-surface-variant">
                                            Already have an account?{' '}
                                            <button
                                                type="button"
                                                onClick={() => switchMode('login')}
                                                tabIndex={isRegister ? 0 : -1}
                                                className="font-semibold text-teal-ink hover:underline"
                                            >
                                                Sign in
                                            </button>
                                        </p>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                </main>
            </div>

            {/* Mobile & Tablet Intentional Single-Column Auth Layout */}
            <div className="min-h-screen lg:hidden flex flex-col bg-light-surface-dim">
                <header className="flex items-center justify-between px-4 py-3.5 bg-light-surface border-b border-light-outline-variant">
                    <Link href="/" className="inline-flex items-center" aria-label="KREVIORA Home">
                        <img src="/images/kreviora-logo.png" alt="KREVIORA" className="h-6 w-auto object-contain" />
                    </Link>
                    <Link href="/" className="font-label text-label-md text-light-on-surface-variant hover:text-deep-navy">
                        Home
                    </Link>
                </header>

                {/* Compact Focused Product Preview */}
                <div className="bg-deep-navy text-white px-4 py-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-[11px] font-medium text-mint">
                            {isRegister ? 'Create your workspace' : 'Welcome back'}
                        </span>
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-white/10 text-slate-200">
                            {FOCUSED_AUTH_PREVIEW.theme}
                        </span>
                    </div>
                    <div className="rounded-lg overflow-hidden border border-white/20 bg-white aspect-[16/10]">
                        <img
                            src={FOCUSED_AUTH_PREVIEW.image}
                            alt={`${FOCUSED_AUTH_PREVIEW.name} sample preview`}
                            className="h-full w-full object-cover object-center"
                        />
                    </div>
                    <p className="font-body text-xs text-slate-300">
                        {FOCUSED_AUTH_PREVIEW.name} — {FOCUSED_AUTH_PREVIEW.industry}
                    </p>
                </div>

                {/* Mobile Form Card */}
                <main className="flex-1 px-4 py-6">
                    <div className="mx-auto max-w-md rounded-xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
                        <div className="grid grid-cols-2 p-1 rounded-lg bg-light-surface-dim border border-light-outline-variant mb-5">
                            <button
                                type="button"
                                onClick={() => switchMode('login')}
                                className={`py-2 rounded-md font-label text-label-md transition-colors ${
                                    !isRegister ? 'bg-light-surface text-deep-navy font-semibold shadow-sm' : 'text-light-on-surface-variant'
                                }`}
                            >
                                Sign in
                            </button>
                            <button
                                type="button"
                                onClick={() => switchMode('register')}
                                className={`py-2 rounded-md font-label text-label-md transition-colors ${
                                    isRegister ? 'bg-light-surface text-deep-navy font-semibold shadow-sm' : 'text-light-on-surface-variant'
                                }`}
                            >
                                Create account
                            </button>
                        </div>

                        {status && !isRegister && (
                            <div className="mb-4 rounded-md border border-success/25 bg-success-container px-3 py-2.5 text-body-sm text-on-success-container">
                                {status}
                            </div>
                        )}

                        {!isRegister ? (
                            <form onSubmit={submitLogin} className="space-y-4">
                                <div>
                                    <label htmlFor="m-login-email" className="block font-label text-label-md text-deep-navy mb-1">Email address</label>
                                    <input
                                        id="m-login-email"
                                        type="email"
                                        value={loginForm.data.email}
                                        onChange={(e) => loginForm.setData('email', e.target.value)}
                                        autoComplete="username"
                                        required
                                        placeholder="you@company.com"
                                        className="w-full rounded-md border border-light-outline-variant px-3.5 py-2.5 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25"
                                    />
                                    {loginForm.errors.email && <p className="mt-1 text-body-sm text-error">{loginForm.errors.email}</p>}
                                </div>
                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <label htmlFor="m-login-password" className="block font-label text-label-md text-deep-navy">Password</label>
                                        {canResetPassword && (
                                            <Link href={route('password.request')} className="font-label text-label-md text-teal-ink hover:underline">
                                                Forgot password?
                                            </Link>
                                        )}
                                    </div>
                                    <div className="relative">
                                        <input
                                            id="m-login-password"
                                            type={showLoginPassword ? 'text' : 'password'}
                                            value={loginForm.data.password}
                                            onChange={(e) => loginForm.setData('password', e.target.value)}
                                            autoComplete="current-password"
                                            required
                                            placeholder="Enter your password"
                                            className="w-full rounded-md border border-light-outline-variant px-3.5 py-2.5 pr-11 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowLoginPassword((s) => !s)}
                                            className="absolute inset-y-0 right-0 flex items-center px-3 text-light-on-surface-variant hover:text-deep-navy"
                                            aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                                        >
                                            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                                {showLoginPassword ? 'visibility_off' : 'visibility'}
                                            </span>
                                        </button>
                                    </div>
                                    {loginForm.errors.password && <p className="mt-1 text-body-sm text-error">{loginForm.errors.password}</p>}
                                </div>
                                <button
                                    type="submit"
                                    disabled={loginForm.processing}
                                    className="w-full rounded-md bg-deep-navy py-3 font-label text-label-lg text-white hover:bg-deep-navy/90 disabled:opacity-60"
                                >
                                    {loginForm.processing ? 'Signing in…' : 'Sign in'}
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={submitRegister} className="space-y-4">
                                <div>
                                    <label htmlFor="m-register-name" className="block font-label text-label-md text-deep-navy mb-1">Full name</label>
                                    <input
                                        id="m-register-name"
                                        type="text"
                                        value={registerForm.data.name}
                                        onChange={(e) => registerForm.setData('name', e.target.value)}
                                        autoComplete="name"
                                        required
                                        placeholder="Alex Mercer"
                                        className="w-full rounded-md border border-light-outline-variant px-3.5 py-2.5 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25"
                                    />
                                    {registerForm.errors.name && <p className="mt-1 text-body-sm text-error">{registerForm.errors.name}</p>}
                                </div>
                                <div>
                                    <label htmlFor="m-register-email" className="block font-label text-label-md text-deep-navy mb-1">Email address</label>
                                    <input
                                        id="m-register-email"
                                        type="email"
                                        value={registerForm.data.email}
                                        onChange={(e) => registerForm.setData('email', e.target.value)}
                                        autoComplete="username"
                                        required
                                        placeholder="you@company.com"
                                        className="w-full rounded-md border border-light-outline-variant px-3.5 py-2.5 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25"
                                    />
                                    {registerForm.errors.email && <p className="mt-1 text-body-sm text-error">{registerForm.errors.email}</p>}
                                </div>
                                <div>
                                    <label htmlFor="m-register-password" className="block font-label text-label-md text-deep-navy mb-1">Password</label>
                                    <div className="relative">
                                        <input
                                            id="m-register-password"
                                            type={showRegisterPassword ? 'text' : 'password'}
                                            value={registerForm.data.password}
                                            onChange={(e) => registerForm.setData('password', e.target.value)}
                                            autoComplete="new-password"
                                            required
                                            placeholder="Create a strong password"
                                            className="w-full rounded-md border border-light-outline-variant px-3.5 py-2.5 pr-11 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowRegisterPassword((s) => !s)}
                                            className="absolute inset-y-0 right-0 flex items-center px-3 text-light-on-surface-variant hover:text-deep-navy"
                                            aria-label={showRegisterPassword ? 'Hide password' : 'Show password'}
                                        >
                                            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                                {showRegisterPassword ? 'visibility_off' : 'visibility'}
                                            </span>
                                        </button>
                                    </div>
                                    {registerForm.errors.password && <p className="mt-1 text-body-sm text-error">{registerForm.errors.password}</p>}
                                </div>
                                <div>
                                    <label htmlFor="m-register-confirm" className="block font-label text-label-md text-deep-navy mb-1">Confirm password</label>
                                    <div className="relative">
                                        <input
                                            id="m-register-confirm"
                                            type={showRegisterConfirm ? 'text' : 'password'}
                                            value={registerForm.data.password_confirmation}
                                            onChange={(e) => registerForm.setData('password_confirmation', e.target.value)}
                                            autoComplete="new-password"
                                            required
                                            placeholder="Repeat your password"
                                            className="w-full rounded-md border border-light-outline-variant px-3.5 py-2.5 pr-11 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowRegisterConfirm((s) => !s)}
                                            className="absolute inset-y-0 right-0 flex items-center px-3 text-light-on-surface-variant hover:text-deep-navy"
                                            aria-label={showRegisterConfirm ? 'Hide password confirmation' : 'Show password confirmation'}
                                        >
                                            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                                {showRegisterConfirm ? 'visibility_off' : 'visibility'}
                                            </span>
                                        </button>
                                    </div>
                                    {registerForm.errors.password_confirmation && (
                                        <p className="mt-1 text-body-sm text-error">{registerForm.errors.password_confirmation}</p>
                                    )}
                                </div>
                                <button
                                    type="submit"
                                    disabled={registerForm.processing}
                                    className="w-full rounded-md bg-deep-navy py-3 font-label text-label-lg text-white hover:bg-deep-navy/90 disabled:opacity-60"
                                >
                                    {registerForm.processing ? 'Creating account…' : 'Create account'}
                                </button>
                            </form>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
