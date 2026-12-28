import React, { useEffect, useRef, useState } from 'react';
import { PageProps } from '@/types';
import { Head, Link } from '@inertiajs/react';
import LayeredHero from '@/Components/Marketing/LayeredHero';
import ScrollStorySection from '@/Components/Marketing/ScrollStorySection';
import ExamplesShowcase from '@/Components/Marketing/ExamplesShowcase';
import ContactSection from '@/Components/Marketing/ContactSection';
import {
    useActiveSection,
    useInView,
    useScrolled,
} from '@/Components/Marketing/motionHooks';
import { PrimaryWebsiteThemeId, WEBSITE_THEMES } from '@/types/theme';

const NAV_ITEMS = [
    { id: 'how-it-works', label: 'How it works' },
    { id: 'examples', label: 'Examples' },
    { id: 'capabilities', label: 'Capabilities' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'faq', label: 'FAQ' },
    { id: 'contact', label: 'Contact' },
];

const THEME_ORDER: PrimaryWebsiteThemeId[] = [
    'warm-classic',
    'elegant-premium',
    'bold-contemporary',
    'editorial-botanical',
    'industrial-precision',
    'tech-clean',
    'modern-minimal',
];

const FAQ_ITEMS = [
    {
        q: 'What happens if my uploaded documents have conflicting information?',
        a: 'KREVIORA never guesses. During fact review, any conflicting prices, hours, or addresses are highlighted side by side with their source files so you can pick the accurate version before generating your website.',
    },
    {
        q: 'Will KREVIORA overwrite the theme I pick for my business website?',
        a: 'No. Once you customize your website theme in the editor, KREVIORA records your manual preference and preserves it across future content edits and regenerations.',
    },
    {
        q: 'Which file formats are supported?',
        a: 'You can upload PDFs, Word documents (DOCX), spreadsheets or menus (CSV/XLSX), images (JPG, PNG), or paste any public website URL.',
    },
    {
        q: 'Are commercial pricing plans active right now?',
        a: 'No. Commercial pricing, usage limits, and payment billing are still pending owner approval and are not active in this release.',
    },
];

function RevealBlock({
    children,
    className = '',
}: {
    children: React.ReactNode;
    className?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const isVisible = useInView(ref);
    return (
        <div
            ref={ref}
            className={`kreviora-reveal ${isVisible ? 'is-visible' : ''} ${className}`}
        >
            {children}
        </div>
    );
}

export default function Welcome({ auth }: PageProps) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [selectedThemeId, setSelectedThemeId] = useState<PrimaryWebsiteThemeId>('warm-classic');
    const [previewViewport, setPreviewViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
    const [visibleBlocks, setVisibleBlocks] = useState<{ story: boolean; offerings: boolean; gallery: boolean }>({
        story: true,
        offerings: true,
        gallery: true,
    });
    const [openFaqIdx, setOpenFaqIdx] = useState<number>(0);

    const isScrolled = useScrolled(24);
    const activeSection = useActiveSection(NAV_ITEMS.map((item) => item.id));

    useEffect(() => {
        if (!mobileMenuOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMobileMenuOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [mobileMenuOpen]);

    const startHref = auth.user ? route('projects.create') : route('register');
    const signInHref = auth.user ? route('dashboard') : route('login');
    const signInLabel = auth.user ? 'Dashboard' : 'Sign in';
    const selectedTheme = WEBSITE_THEMES[selectedThemeId] || WEBSITE_THEMES['warm-classic'];

    const toggleBlock = (key: 'story' | 'offerings' | 'gallery') => {
        setVisibleBlocks((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const viewportWidthClass =
        previewViewport === 'desktop'
            ? 'w-full'
            : previewViewport === 'tablet'
              ? 'w-full max-w-[72%] mx-auto'
              : 'w-full max-w-[48%] sm:max-w-[42%] mx-auto';

    return (
        <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body antialiased selection:bg-teal/20 selection:text-deep-navy">
            <Head title="KREVIORA — From Business Ideas to Digital Experiences" />

            {/* 1. Navigation with scroll-state transition & active Teal underline */}
            <header
                className={`sticky top-0 z-40 transition-all duration-200 ${
                    isScrolled
                        ? 'bg-white/92 backdrop-blur-md border-b border-light-outline-variant shadow-[0_10px_28px_-18px_rgba(15,23,42,0.18)]'
                        : 'bg-light-surface border-b border-light-outline-variant/60'
                }`}
            >
                <div
                    className={`max-w-[1280px] mx-auto px-5 sm:px-md lg:px-3xl flex items-center justify-between gap-md lg:gap-xl transition-[height] duration-200 ${
                        isScrolled ? 'h-[68px]' : 'h-[76px]'
                    }`}
                >
                    <Link href="/" className="flex items-center shrink-0" aria-label="KREVIORA Home">
                        <img
                            src="/images/kreviora-logo.png"
                            alt="KREVIORA"
                            className="h-[26px] sm:h-[28px] w-auto object-contain"
                        />
                    </Link>

                    <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
                        {NAV_ITEMS.map((item) => {
                            const isActive = activeSection === item.id;
                            return (
                                <a
                                    key={item.id}
                                    href={`#${item.id}`}
                                    className={`relative py-2 font-label text-label-lg transition-colors duration-state-change ${
                                        isActive
                                            ? 'text-deep-navy font-semibold'
                                            : 'text-light-on-surface-variant hover:text-deep-navy'
                                    }`}
                                >
                                    {item.label}
                                    <span
                                        aria-hidden="true"
                                        className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-teal transition-transform duration-200 origin-left ${
                                            isActive ? 'scale-x-100' : 'scale-x-0'
                                        }`}
                                    />
                                </a>
                            );
                        })}
                    </nav>

                    <div className="flex items-center gap-sm lg:gap-md shrink-0">
                        <Link
                            href={signInHref}
                            className="hidden sm:inline-flex items-center justify-center px-md py-sm min-h-[40px] rounded-md text-deep-navy hover:bg-light-surface-container-low transition-colors duration-state-change"
                        >
                            <span className="font-label text-label-lg font-medium">{signInLabel}</span>
                        </Link>
                        <Link
                            href={startHref}
                            className="inline-flex items-center justify-center gap-sm px-md lg:px-lg py-sm min-h-[40px] rounded-md bg-deep-navy text-white hover:bg-deep-navy/90 hover:-translate-y-[1px] transition-all duration-state-change shadow-sm"
                        >
                            <span className="font-label text-label-lg font-medium">Create website</span>
                        </Link>
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((open) => !open)}
                            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-light-outline-variant text-deep-navy hover:bg-light-surface-container-low transition-colors"
                            aria-label="Toggle navigation menu"
                            aria-expanded={mobileMenuOpen}
                        >
                            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                                {mobileMenuOpen ? 'close' : 'menu'}
                            </span>
                        </button>
                    </div>
                </div>

                {/* Animated Mobile Navigation Drawer */}
                <div className="lg:hidden kreviora-accordion-panel" data-open={mobileMenuOpen}>
                    <div className="kreviora-accordion-inner">
                        <div className="border-t border-light-outline-variant bg-light-surface px-5 sm:px-md py-md flex flex-col gap-xs">
                            {NAV_ITEMS.map((item) => (
                                <a
                                    key={item.id}
                                    href={`#${item.id}`}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="py-2 font-label text-label-lg text-light-on-surface-variant hover:text-deep-navy"
                                >
                                    {item.label}
                                </a>
                            ))}
                            <div className="pt-sm mt-xs border-t border-light-outline-variant flex items-center gap-sm">
                                <Link
                                    href={signInHref}
                                    className="flex-1 inline-flex items-center justify-center px-md py-sm min-h-[42px] rounded-md border border-light-outline-variant font-label text-label-lg font-medium text-deep-navy"
                                >
                                    {signInLabel}
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main id="top" className="flex-1">
                {/* 2. Layered Interactive Hero */}
                <LayeredHero startHref={startHref} />

                {/* 3. Value Proposition Strip */}
                <section className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <div className="max-w-[1280px] mx-auto px-5 sm:px-md lg:px-3xl py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                            { icon: 'fact_check', title: 'Verified business facts', copy: 'Grounded directly in your uploaded files and URLs.' },
                            { icon: 'auto_awesome_mosaic', title: 'Creative Blueprints', copy: 'Hero, offerings, story, and gallery match your niche.' },
                            { icon: 'palette', title: '7 independent themes', copy: 'Owner choices persist across edits and regenerations.' },
                            { icon: 'devices', title: 'Responsive & isolated', copy: 'Customer sites stay fully isolated from app styling.' },
                        ].map((item) => (
                            <div key={item.title} className="group flex items-start gap-3">
                                <span className="w-9 h-9 rounded-md bg-white border border-light-outline-variant flex items-center justify-center text-teal-ink shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5">
                                    <span className="material-symbols-outlined text-[19px]" aria-hidden="true">{item.icon}</span>
                                </span>
                                <div>
                                    <p className="font-title text-[15px] font-semibold text-deep-navy">{item.title}</p>
                                    <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">{item.copy}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 4. Pinned Scrubbed 5-Stage Scroll Story */}
                <ScrollStorySection />

                {/* 5. Filterable Examples Gallery with Lightbox */}
                <ExamplesShowcase />

                {/* 6. Interactive Micro-UI Capabilities */}
                <section id="capabilities" className="scroll-mt-20 bg-light-surface-dim border-b border-light-outline-variant">
                    <RevealBlock className="max-w-[1280px] mx-auto px-5 sm:px-md lg:px-3xl py-16 sm:py-2xl lg:py-4xl grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-start">
                        <div className="lg:col-span-5 flex flex-col gap-md lg:sticky lg:top-[108px]">
                            <span className="font-label text-label-md font-medium text-teal-ink">Built for accuracy</span>
                            <h2 className="font-display text-display-md-mobile lg:text-display-md font-bold text-deep-navy text-balance">
                                Fact-first website creation, never guesswork.
                            </h2>
                            <p className="font-body text-body-md text-light-on-surface-variant max-w-[44ch] text-pretty">
                                Small businesses and agencies need websites that reflect real offerings, real locations, and real details. Every capability protects factual integrity and design coherence.
                            </p>
                        </div>

                        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
                            {/* Tile 1: Source-linked extraction */}
                            <article className="kreviora-card-accent group bg-light-surface border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-18px_rgba(15,23,42,0.16)]">
                                <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-3 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono text-[10px] text-teal-ink">brochure.pdf · p.2</span>
                                        <span className="w-2 h-2 rounded-full bg-teal" aria-hidden="true" />
                                    </div>
                                    <div className="h-2 w-4/5 rounded-sm bg-teal/30 transition-all duration-300 group-hover:w-full group-hover:bg-teal/45" />
                                    <div className="h-2 w-3/5 rounded-sm bg-deep-navy/15" />
                                </div>
                                <div className="space-y-1.5">
                                    <h3 className="font-title text-title-lg font-semibold text-deep-navy">Source-linked extraction</h3>
                                    <p className="font-body text-body-sm text-light-on-surface-variant">Every extracted claim stays tied to its uploaded file or URL so you can verify details before generation.</p>
                                </div>
                            </article>

                            {/* Tile 2: Conflict & fact guard */}
                            <article className="kreviora-card-accent group bg-light-surface border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-18px_rgba(15,23,42,0.16)]">
                                <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-3 space-y-1.5">
                                    <div className="flex items-center justify-between px-2 py-1 rounded bg-white border border-light-outline-variant text-[10px]">
                                        <span className="font-mono text-light-on-surface-variant line-through">Unverified claim</span>
                                        <span className="font-mono text-error">blocked</span>
                                    </div>
                                    <div className="flex items-center justify-between px-2 py-1 rounded bg-teal-tint border border-teal/35 text-[10px] transition-transform duration-300 group-hover:translate-x-0.5">
                                        <span className="font-mono text-deep-navy font-medium">Confirmed source</span>
                                        <span className="font-mono text-teal-ink font-semibold">kept</span>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <h3 className="font-title text-title-lg font-semibold text-deep-navy">Conflict &amp; fact guard</h3>
                                    <p className="font-body text-body-sm text-light-on-surface-variant">Disagreements across source files are surfaced side by side, and built-in checks help block unverified claims.</p>
                                </div>
                            </article>

                            {/* Tile 3: Composable layouts */}
                            <article className="kreviora-card-accent group bg-light-surface border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-18px_rgba(15,23,42,0.16)]">
                                <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-3 grid grid-cols-3 gap-1.5">
                                    <div className="col-span-2 h-8 rounded-sm bg-deep-navy/85 transition-transform duration-300 group-hover:translate-x-0.5" />
                                    <div className="h-8 rounded-sm bg-teal/35 transition-transform duration-300 group-hover:-translate-y-0.5" />
                                    <div className="h-6 rounded-sm bg-white border border-light-outline-variant" />
                                    <div className="h-6 rounded-sm bg-white border border-light-outline-variant" />
                                    <div className="h-6 rounded-sm bg-white border border-light-outline-variant" />
                                </div>
                                <div className="space-y-1.5">
                                    <h3 className="font-title text-title-lg font-semibold text-deep-navy">Composable layouts</h3>
                                    <p className="font-body text-body-sm text-light-on-surface-variant">Five hero structures, four offerings layouts, three story styles, and three gallery formats adapt to each business.</p>
                                </div>
                            </article>

                            {/* Tile 4: Theme isolation */}
                            <article className="kreviora-card-accent group bg-light-surface border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-18px_rgba(15,23,42,0.16)]">
                                <div className="rounded-md border border-dashed border-deep-navy/30 bg-white p-2.5">
                                    <div className="rounded border border-teal/40 bg-teal-tint/60 p-2.5 flex items-center justify-between transition-transform duration-300 group-hover:scale-[1.02]">
                                        <span className="font-mono text-[10px] text-teal-ink font-medium">.public-site-root</span>
                                        <span className="material-symbols-outlined text-[15px] text-teal-ink" aria-hidden="true">shield</span>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <h3 className="font-title text-title-lg font-semibold text-deep-navy">Theme isolation</h3>
                                    <p className="font-body text-body-sm text-light-on-surface-variant">Published websites render inside an isolated styling root with typography and palettes independent of KREVIORA.</p>
                                </div>
                            </article>
                        </div>
                    </RevealBlock>
                </section>

                {/* 7. Interactive Customisation & Editing Studio */}
                <section className="bg-light-surface border-b border-light-outline-variant">
                    <RevealBlock className="max-w-[1280px] mx-auto px-5 sm:px-md lg:px-3xl py-16 sm:py-2xl lg:py-4xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                        <div className="lg:col-span-5 space-y-6">
                            <div className="space-y-3">
                                <span className="font-label text-label-md font-medium text-teal-ink">Full owner control</span>
                                <h2 className="font-display text-display-md-mobile lg:text-display-md font-bold text-deep-navy text-balance">
                                    AI proposes the direction. You own the final look.
                                </h2>
                                <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed text-pretty">
                                    Switch themes, toggle sections, and inspect desktop, tablet, and mobile layouts live. Once you customize your theme, future regenerations preserve your choices.
                                </p>
                            </div>

                            {/* 7 Theme Selector Tabs */}
                            <div className="space-y-2">
                                <p className="font-mono text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                                    Customer website theme
                                </p>
                                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Customer website themes">
                                    {THEME_ORDER.map((themeId) => {
                                        const t = WEBSITE_THEMES[themeId];
                                        const isSelected = themeId === selectedThemeId;
                                        return (
                                            <button
                                                key={themeId}
                                                type="button"
                                                role="tab"
                                                aria-selected={isSelected}
                                                onClick={() => setSelectedThemeId(themeId)}
                                                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border font-mono text-[11px] transition-all duration-200 ${
                                                    isSelected
                                                        ? 'border-deep-navy bg-deep-navy text-white shadow-sm'
                                                        : 'border-light-outline-variant bg-light-surface-container-low text-deep-navy hover:border-deep-navy/40'
                                                }`}
                                            >
                                                <span
                                                    className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                                                    style={{ backgroundColor: t.accentPrimary }}
                                                    aria-hidden="true"
                                                />
                                                {themeId}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Interactive Section Toggle Controls */}
                            <div className="space-y-2 pt-1">
                                <p className="font-mono text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                                    Toggle preview sections
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {(['story', 'offerings', 'gallery'] as const).map((key) => {
                                        const on = visibleBlocks[key];
                                        return (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => toggleBlock(key)}
                                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-label text-[12px] font-medium capitalize transition-colors ${
                                                    on
                                                        ? 'bg-teal-tint border-teal/40 text-teal-ink'
                                                        : 'bg-white border-light-outline-variant text-light-on-surface-variant'
                                                }`}
                                            >
                                                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                                                    {on ? 'visibility' : 'visibility_off'}
                                                </span>
                                                {key}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Right Live Morphing Studio Specimen Frame */}
                        <div className="lg:col-span-7">
                            <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-4 sm:p-6 space-y-4 shadow-[0_24px_56px_-24px_rgba(15,23,42,0.16)]">
                                {/* Top Toolbar */}
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <span className="font-title text-[15px] font-semibold text-deep-navy">
                                            {selectedTheme.name}
                                        </span>
                                        <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded bg-white border border-light-outline-variant text-teal-ink">
                                            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">lock</span>
                                            user_customized
                                        </span>
                                    </div>

                                    <div className="inline-flex p-0.5 rounded-md border border-light-outline-variant bg-white">
                                        {(['desktop', 'tablet', 'mobile'] as const).map((mode) => (
                                            <button
                                                key={mode}
                                                type="button"
                                                onClick={() => setPreviewViewport(mode)}
                                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-mono text-[10px] capitalize transition-colors ${
                                                    previewViewport === mode
                                                        ? 'bg-deep-navy text-white'
                                                        : 'text-light-on-surface-variant hover:text-deep-navy'
                                                }`}
                                            >
                                                {mode}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Morphing Isolated Preview Container */}
                                <div className="bg-slate-200/45 rounded-lg p-3 sm:p-4 border border-light-outline-variant overflow-hidden">
                                    <div
                                        className={`public-site-root border p-5 sm:p-6 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${viewportWidthClass} ${selectedTheme.radiusCard}`}
                                        style={{
                                            backgroundColor: selectedTheme.bgCanvas,
                                            borderColor: selectedTheme.borderSubtle,
                                            color: selectedTheme.textPrimary,
                                            fontFamily: selectedTheme.fontBody,
                                        }}
                                    >
                                        <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b" style={{ borderColor: selectedTheme.borderSubtle }}>
                                            <span className="text-[12px] font-semibold truncate" style={{ fontFamily: selectedTheme.fontHeading }}>
                                                {selectedTheme.name}
                                            </span>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: selectedTheme.bgCanvas }} />
                                                <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: selectedTheme.bgSurface }} />
                                                <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: selectedTheme.accentPrimary }} />
                                            </div>
                                        </div>

                                        <div className="space-y-2.5">
                                            <span
                                                className="inline-block px-2 py-0.5 text-[10px] rounded-full border"
                                                style={{
                                                    backgroundColor: selectedTheme.accentSoft,
                                                    borderColor: selectedTheme.borderAccent,
                                                    color: selectedTheme.accentPrimary,
                                                }}
                                            >
                                                {selectedTheme.tagline}
                                            </span>
                                            <h3
                                                className="text-xl sm:text-[24px] leading-tight font-bold"
                                                style={{ fontFamily: selectedTheme.fontHeading, color: selectedTheme.textPrimary }}
                                            >
                                                Independent palette &amp; typography.
                                            </h3>
                                            <div className="pt-1 flex flex-wrap gap-2">
                                                <span
                                                    className={`inline-flex items-center px-3.5 py-1.5 text-[12px] font-semibold ${selectedTheme.radiusButton}`}
                                                    style={{ backgroundColor: selectedTheme.accentPrimary, color: selectedTheme.accentText }}
                                                >
                                                    Primary CTA
                                                </span>
                                                <span
                                                    className={`inline-flex items-center px-3.5 py-1.5 text-[12px] font-medium border ${selectedTheme.radiusButton}`}
                                                    style={{
                                                        backgroundColor: selectedTheme.bgSurface,
                                                        borderColor: selectedTheme.borderAccent,
                                                        color: selectedTheme.textPrimary,
                                                    }}
                                                >
                                                    Secondary
                                                </span>
                                            </div>
                                        </div>

                                        {/* Dynamic Toggled Section Skeletons */}
                                        <div className="mt-4 pt-3 border-t space-y-2" style={{ borderColor: selectedTheme.borderSubtle }}>
                                            {visibleBlocks.story && (
                                                <div className="p-2.5 rounded border text-[11px] flex items-center justify-between" style={{ backgroundColor: selectedTheme.bgAlt, borderColor: selectedTheme.borderSubtle }}>
                                                    <span className="font-medium">Story &amp; Heritage</span>
                                                    <span className="opacity-65 font-mono text-[10px]">visible</span>
                                                </div>
                                            )}
                                            {visibleBlocks.offerings && (
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div className="p-2 rounded border text-[10px] font-medium" style={{ backgroundColor: selectedTheme.bgSurface, borderColor: selectedTheme.borderSubtle }}>Offering 01</div>
                                                    <div className="p-2 rounded border text-[10px] font-medium" style={{ backgroundColor: selectedTheme.bgSurface, borderColor: selectedTheme.borderSubtle }}>Offering 02</div>
                                                </div>
                                            )}
                                            {visibleBlocks.gallery && (
                                                <div className="grid grid-cols-3 gap-1.5">
                                                    <div className="h-6 rounded-sm border" style={{ backgroundColor: selectedTheme.accentSoft, borderColor: selectedTheme.borderAccent }} />
                                                    <div className="h-6 rounded-sm border" style={{ backgroundColor: selectedTheme.bgAlt, borderColor: selectedTheme.borderSubtle }} />
                                                    <div className="h-6 rounded-sm border" style={{ backgroundColor: selectedTheme.accentSoft, borderColor: selectedTheme.borderAccent }} />
                                                </div>
                                            )}
                                            {!visibleBlocks.story && !visibleBlocks.offerings && !visibleBlocks.gallery && (
                                                <p className="text-[11px] opacity-65 text-center py-2">All optional sections hidden.</p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-2.5 text-[12px]">
                                    <div className="rounded-md border border-light-outline-variant bg-white px-3 py-2">
                                        <p className="font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Type</p>
                                        <p className="font-mono text-[11px] text-deep-navy mt-0.5 capitalize">{selectedTheme.fontCategory}</p>
                                    </div>
                                    <div className="rounded-md border border-light-outline-variant bg-white px-3 py-2">
                                        <p className="font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Accent</p>
                                        <p className="font-mono text-[11px] text-deep-navy mt-0.5">{selectedTheme.accentPrimary}</p>
                                    </div>
                                    <div className="rounded-md border border-light-outline-variant bg-white px-3 py-2">
                                        <p className="font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Canvas</p>
                                        <p className="font-mono text-[11px] text-deep-navy mt-0.5">{selectedTheme.bgCanvas}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </RevealBlock>
                </section>

                {/* 8. Pricing — Restored Elevated Commercial Hierarchy (Pending Owner Approval) */}
                <section id="pricing" className="scroll-mt-20 bg-light-surface-dim border-b border-light-outline-variant">
                    <RevealBlock className="max-w-[1280px] mx-auto px-5 sm:px-md lg:px-3xl py-16 sm:py-2xl lg:py-4xl flex flex-col gap-12">
                        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                            <div className="max-w-2xl flex flex-col gap-sm">
                                <span className="font-label text-label-md font-medium text-teal-ink">Plans &amp; pricing</span>
                                <h2 className="font-display text-display-md-mobile lg:text-display-md font-bold text-deep-navy text-balance">
                                    Start building, launch when plans are finalized.
                                </h2>
                                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                                    Explore document intake, fact verification, and theme customization today. Commercial pricing and billing commitments remain pending owner approval.
                                </p>
                            </div>
                            <span className="self-start lg:self-end inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-light-outline-variant font-mono text-[11px] text-light-on-surface-variant shrink-0">
                                <span className="w-2 h-2 rounded-full bg-warning" aria-hidden="true" />
                                Billing not active
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-7 items-stretch pt-2">
                            {/* Starter */}
                            <article className="kreviora-card-accent rounded-xl border border-light-outline-variant p-8 flex flex-col justify-between gap-8 bg-light-surface overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-16px_rgba(15,23,42,0.14)]">
                                <div className="flex flex-col gap-5">
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="font-title text-title-lg font-bold text-deep-navy">Starter</h3>
                                        <span className="font-label text-label-sm text-light-on-surface-variant">For solo founders</span>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="font-display text-display-md font-bold text-deep-navy tabular-nums">
                                            TBD<span className="text-body-md text-light-on-surface-variant font-normal"> / month</span>
                                        </p>
                                        <p className="font-mono text-[11px] text-light-on-surface-variant">Pending owner approval</p>
                                    </div>
                                    <ul className="flex flex-col gap-3 font-body text-body-md text-light-on-surface-variant border-t border-light-outline-variant pt-5">
                                        <li className="flex items-center gap-2.5"><span className="material-symbols-outlined text-[18px] text-teal-ink" aria-hidden="true">check</span>Source upload &amp; URL intake</li>
                                        <li className="flex items-center gap-2.5"><span className="material-symbols-outlined text-[18px] text-teal-ink" aria-hidden="true">check</span>Fact review &amp; conflict checks</li>
                                        <li className="flex items-center gap-2.5"><span className="material-symbols-outlined text-[18px] text-teal-ink" aria-hidden="true">check</span>Visual editor &amp; public link</li>
                                    </ul>
                                </div>
                                <Link href={startHref} className="w-full inline-flex items-center justify-center py-3 px-6 min-h-[46px] rounded-md border border-light-outline-variant font-label text-label-lg font-medium text-deep-navy hover:border-deep-navy/40 hover:bg-light-surface-container-low transition-colors">
                                    Create account
                                </Link>
                            </article>

                            {/* Studio — Elevated Focal Card */}
                            <article className="md:-translate-y-3 rounded-xl border-2 border-deep-navy p-8 flex flex-col justify-between gap-8 bg-light-surface shadow-[0_24px_54px_-16px_rgba(15,23,42,0.2)] transition-all duration-300 hover:md:-translate-y-4 hover:shadow-[0_28px_60px_-16px_rgba(15,23,42,0.26)]">
                                <div className="flex flex-col gap-5">
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="font-title text-title-lg font-bold text-deep-navy">Studio</h3>
                                        <span className="px-2.5 py-1 rounded-full bg-teal-tint border border-teal/35 text-teal-ink font-label text-[11px] font-semibold">
                                            Planned core tier
                                        </span>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="font-display text-display-md font-bold text-deep-navy tabular-nums">
                                            TBD<span className="text-body-md text-light-on-surface-variant font-normal"> / month</span>
                                        </p>
                                        <p className="font-mono text-[11px] text-teal-ink">Pending owner approval</p>
                                    </div>
                                    <ul className="flex flex-col gap-3 font-body text-body-md text-light-on-surface-variant border-t border-light-outline-variant pt-5">
                                        <li className="flex items-center gap-2.5"><span className="material-symbols-outlined text-[18px] text-teal-ink" aria-hidden="true">check</span>Multiple business projects</li>
                                        <li className="flex items-center gap-2.5"><span className="material-symbols-outlined text-[18px] text-teal-ink" aria-hidden="true">check</span>All 7 independent site themes</li>
                                        <li className="flex items-center gap-2.5"><span className="material-symbols-outlined text-[18px] text-teal-ink" aria-hidden="true">check</span>Persistent owner theme lock</li>
                                    </ul>
                                </div>
                                <Link href={startHref} className="group w-full inline-flex items-center justify-center gap-2 py-3 px-6 min-h-[46px] rounded-md bg-deep-navy text-white font-label text-label-lg font-medium hover:bg-deep-navy/92 transition-colors shadow-sm">
                                    <span>Get started</span>
                                    <span className="material-symbols-outlined text-[18px] text-mint transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true">arrow_forward</span>
                                </Link>
                            </article>

                            {/* Agency */}
                            <article className="kreviora-card-accent rounded-xl border border-light-outline-variant p-8 flex flex-col justify-between gap-8 bg-light-surface overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-16px_rgba(15,23,42,0.14)]">
                                <div className="flex flex-col gap-5">
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="font-title text-title-lg font-bold text-deep-navy">Agency</h3>
                                        <span className="font-label text-label-sm text-light-on-surface-variant">For client teams</span>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="font-display text-display-md font-bold text-deep-navy tabular-nums">
                                            Custom
                                        </p>
                                        <p className="font-mono text-[11px] text-light-on-surface-variant">Pending rollout details</p>
                                    </div>
                                    <ul className="flex flex-col gap-3 font-body text-body-md text-light-on-surface-variant border-t border-light-outline-variant pt-5">
                                        <li className="flex items-center gap-2.5"><span className="material-symbols-outlined text-[18px] text-teal-ink" aria-hidden="true">check</span>Multi-client website workflows</li>
                                        <li className="flex items-center gap-2.5"><span className="material-symbols-outlined text-[18px] text-teal-ink" aria-hidden="true">check</span>Source-verified client content</li>
                                        <li className="flex items-center gap-2.5"><span className="material-symbols-outlined text-[18px] text-teal-ink" aria-hidden="true">check</span>Direct requirements discussion</li>
                                    </ul>
                                </div>
                                <a href="#contact" className="w-full inline-flex items-center justify-center py-3 px-6 min-h-[46px] rounded-md border border-light-outline-variant font-label text-label-lg font-medium text-deep-navy hover:border-deep-navy/40 hover:bg-light-surface-container-low transition-colors">
                                    Contact us
                                </a>
                            </article>
                        </div>

                        <p className="font-mono text-[12px] text-light-on-surface-variant">
                            Note: Illustrative tier structure preserved for layout review. Final commercial pricing, usage limits, and payment billing are not confirmed or active.
                        </p>
                    </RevealBlock>
                </section>

                {/* 9. Smooth Animated FAQ Accordion */}
                <section id="faq" className="scroll-mt-20 bg-light-surface border-b border-light-outline-variant">
                    <RevealBlock className="max-w-[1280px] mx-auto px-5 sm:px-md lg:px-3xl py-16 sm:py-2xl lg:py-4xl grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl">
                        <div className="lg:col-span-4 flex flex-col gap-sm">
                            <span className="font-label text-label-md font-medium text-teal-ink">Questions</span>
                            <h2 className="font-headline text-headline-lg font-bold text-deep-navy">Frequently asked</h2>
                            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                                Key answers about fact verification, independent themes, and supported source formats.
                            </p>
                        </div>

                        <div className="lg:col-span-8 flex flex-col gap-3">
                            {FAQ_ITEMS.map((item, idx) => {
                                const isOpen = openFaqIdx === idx;
                                const panelId = `faq-panel-${idx}`;
                                return (
                                    <div
                                        key={item.q}
                                        className={`rounded-lg border transition-colors duration-200 ${
                                            isOpen
                                                ? 'bg-light-surface border-deep-navy/25 shadow-[0_10px_28px_-18px_rgba(15,23,42,0.18)]'
                                                : 'bg-light-surface-container-low border-light-outline-variant hover:border-deep-navy/20'
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            aria-expanded={isOpen}
                                            aria-controls={panelId}
                                            onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                                            className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 font-title text-title-md font-semibold text-deep-navy"
                                        >
                                            <span>{item.q}</span>
                                            <span
                                                className={`material-symbols-outlined text-title-lg text-light-on-surface-variant shrink-0 transition-transform duration-300 ${
                                                    isOpen ? 'rotate-180 text-teal-ink' : ''
                                                }`}
                                                aria-hidden="true"
                                            >
                                                expand_more
                                            </span>
                                        </button>
                                        <div id={panelId} className="kreviora-accordion-panel" data-open={isOpen}>
                                            <div className="kreviora-accordion-inner">
                                                <p className="px-5 sm:px-6 pb-5 sm:pb-6 pt-0 font-body text-body-md text-light-on-surface-variant text-pretty">
                                                    {item.a}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </RevealBlock>
                </section>

                {/* 10. Contact & Enquiry Section */}
                <ContactSection />

                {/* 11. Closing CTA Band */}
                <section className="bg-deep-navy text-white kreviora-dark-grid-bg kreviora-dark-atmosphere">
                    <div className="max-w-[1280px] mx-auto px-5 sm:px-md lg:px-3xl py-20 lg:py-24 flex flex-col items-center text-center gap-6">
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-teal/30 bg-teal/10 font-label text-label-sm font-medium text-mint">
                            <span className="kreviora-pulse-dot w-1.5 h-1.5 rounded-full bg-teal" aria-hidden="true" />
                            From business ideas to digital experiences
                        </span>
                        <h2 className="font-display text-display-md-mobile sm:text-display-md lg:text-[42px] lg:leading-[1.14] font-bold max-w-2xl text-white text-balance">
                            Ready to turn your real business materials into a finished website?
                        </h2>
                        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                            <Link
                                href={startHref}
                                className="group inline-flex items-center gap-2 rounded-md bg-white text-deep-navy px-7 py-3.5 min-h-[48px] font-label text-label-lg font-semibold hover:bg-slate-100 hover:-translate-y-[1px] transition-all"
                            >
                                Create your account
                                <span className="material-symbols-outlined text-[18px] text-teal-ink transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true">arrow_forward</span>
                            </Link>
                            <Link
                                href={signInHref}
                                className="inline-flex items-center gap-2 rounded-md border border-white/25 px-7 py-3.5 min-h-[48px] font-label text-label-lg font-medium text-white hover:bg-white/10 transition-colors"
                            >
                                {signInLabel}
                            </Link>
                        </div>
                    </div>
                </section>
            </main>

            {/* 12. Footer */}
            <footer className="bg-light-surface border-t border-light-outline-variant">
                <div className="max-w-[1280px] mx-auto px-5 sm:px-md lg:px-3xl py-10 sm:py-12 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="flex flex-col gap-xs">
                        <img
                            src="/images/kreviora-logo.png"
                            alt="KREVIORA"
                            className="h-6 w-auto object-contain self-start"
                        />
                        <p className="font-label text-label-md text-light-on-surface-variant">
                            From business ideas to digital experiences
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-body text-body-sm text-light-on-surface-variant">
                        {NAV_ITEMS.map((item) => (
                            <a key={item.id} href={`#${item.id}`} className="hover:text-deep-navy transition-colors">
                                {item.label}
                            </a>
                        ))}
                        <span className="font-mono text-[12px]">© 2026 KREVIORA</span>
                    </div>
                </div>
            </footer>
        </div>
    );
}
