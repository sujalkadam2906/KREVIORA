import React, { useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    useHeroScrollVars,
    usePointerParallaxVars,
} from '@/Components/Marketing/motionHooks';
import { PrimaryWebsiteThemeId, WEBSITE_THEMES } from '@/types/theme';

interface LayeredHeroProps {
    startHref: string;
}

interface HeroDirection {
    themeId: PrimaryWebsiteThemeId;
    label: string;
    heroVariant: string;
    offeringsVariant: string;
    headline: string;
    subcopy: string;
    cta: string;
}

const HERO_DIRECTIONS: HeroDirection[] = [
    {
        themeId: 'warm-classic',
        label: 'Warm Editorial',
        heroVariant: 'split-editorial',
        offeringsVariant: 'menu-grid',
        headline: 'Small-batch coffee roasted daily in Melbourne.',
        subcopy: 'Wholesale blends, single-origin subscriptions, and café supply.',
        cta: 'Explore menu',
    },
    {
        themeId: 'editorial-botanical',
        label: 'Botanical',
        heroVariant: 'showcase-frame',
        offeringsVariant: 'editorial-cards',
        headline: 'Calm, seasonal craft rooted in real sourcing.',
        subcopy: 'Direct trade roasters supplying cafés and neighbourhood bars.',
        cta: 'View offerings',
    },
    {
        themeId: 'modern-minimal',
        label: 'Minimal',
        heroVariant: 'centered-typographic',
        offeringsVariant: 'capability-rows',
        headline: 'Northbridge Roasters — Melbourne.',
        subcopy: 'Traceable coffee roasting for hospitality teams.',
        cta: 'Wholesale enquiry',
    },
    {
        themeId: 'tech-clean',
        label: 'Tech Clean',
        heroVariant: 'minimal-b2b',
        offeringsVariant: 'capability-rows',
        headline: 'Automated wholesale coffee supply for modern cafés.',
        subcopy: 'Weekly schedules, live blend catalog, and roastery training.',
        cta: 'Get started',
    },
];

export default function LayeredHero({ startHref }: LayeredHeroProps) {
    const heroRef = useRef<HTMLElement>(null);
    const [activeDirIdx, setActiveDirIdx] = useState(0);

    // Zero-re-render GPU custom property updates (--px, --py, --hero-scroll)
    usePointerParallaxVars(heroRef, 14);
    useHeroScrollVars(heroRef);

    const activeDir = HERO_DIRECTIONS[activeDirIdx];
    const theme = WEBSITE_THEMES[activeDir.themeId];

    return (
        <section
            ref={heroRef}
            className="relative overflow-x-clip bg-light-surface border-b border-light-outline-variant kreviora-grid-bg kreviora-hero-atmosphere"
        >
            {/* Soft bottom fade into neutral strip */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white to-transparent"
            />

            <div className="relative max-w-[1280px] mx-auto px-5 sm:px-md lg:px-3xl pt-12 pb-16 sm:pt-16 sm:pb-20 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
                {/* Plane 2 — Editorial Foreground Copy (opposing scroll shift upward) */}
                <div
                    style={{
                        transform: 'translate3d(0, calc(var(--hero-scroll, 0) * -26px), 0)',
                    }}
                    className="lg:col-span-5 flex flex-col gap-6 z-20 min-w-0 will-change-transform"
                >
                    <div className="kreviora-fade-up inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-light-surface/95 border border-light-outline-variant shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)]">
                        <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                            <span className="kreviora-pulse-dot absolute inset-0 rounded-full bg-teal/60" />
                            <span className="relative h-2 w-2 rounded-full bg-teal" />
                        </span>
                        <span className="font-label text-label-sm font-medium text-deep-navy">
                            From business ideas to digital experiences
                        </span>
                    </div>

                    <h1 className="kreviora-fade-up kreviora-delay-1 font-display text-display-lg-mobile sm:text-[46px] sm:leading-[1.07] lg:text-[54px] lg:leading-[1.05] tracking-[-0.03em] font-bold text-deep-navy text-balance">
                        Turn your real business documents into a finished website.
                    </h1>

                    <p className="kreviora-fade-up kreviora-delay-2 font-body text-body-lg text-light-on-surface-variant max-w-[44ch] text-pretty">
                        Share a brochure, service menu, catalogue, or existing website URL. KREVIORA verifies your facts, selects a tailored creative direction, and builds an editable website ready to publish.
                    </p>

                    <div className="kreviora-fade-up kreviora-delay-3 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                        <Link
                            href={startHref}
                            className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-md bg-deep-navy text-white font-label text-label-lg font-medium hover:bg-deep-navy/92 hover:-translate-y-[1px] shadow-[0_10px_24px_-10px_rgba(15,23,42,0.4)] transition-all"
                        >
                            <span>Create your website</span>
                            <span className="material-symbols-outlined text-[18px] text-mint transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true">arrow_forward</span>
                        </Link>
                        <a
                            href="#how-it-works"
                            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-md bg-light-surface text-deep-navy border border-light-outline-variant font-label text-label-lg font-medium hover:border-deep-navy/35 hover:bg-light-surface-container-low transition-all"
                        >
                            <span className="material-symbols-outlined text-[18px] text-teal-ink" aria-hidden="true">layers</span>
                            <span>See how it works</span>
                        </a>
                    </div>

                    {/* Capability Signals (no unverified numeric claims) */}
                    <div className="kreviora-fade-up kreviora-delay-4 grid grid-cols-3 gap-4 pt-6 border-t border-light-outline-variant">
                        <div>
                            <p className="font-title text-[15px] font-semibold text-deep-navy">Source-cited</p>
                            <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">Verified facts</p>
                        </div>
                        <div>
                            <p className="font-title text-[15px] font-semibold text-deep-navy">7 themes</p>
                            <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">Isolated CSS</p>
                        </div>
                        <div>
                            <p className="font-title text-[15px] font-semibold text-deep-navy">Zero code</p>
                            <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">Visual editor</p>
                        </div>
                    </div>
                </div>

                {/* Plane 1 & 3 — Multi-Plane Layered Product Composition (opposing scroll shift downward) */}
                <div
                    style={{
                        transform: 'translate3d(0, calc(var(--hero-scroll, 0) * 22px), 0)',
                    }}
                    className="lg:col-span-7 relative min-w-0 will-change-transform"
                >
                    {/* Desktop / Tablet Overlapping Layered Stage */}
                    <div className="hidden sm:block relative h-[520px] lg:h-[545px] w-full max-w-[700px] mx-auto lg:ml-auto lg:mr-0">
                        {/* BACK-LEFT PLANE: Tilted Source Document Card (outer owns parallax+rotate, inner owns entrance, nested owns float) */}
                        <div
                            style={{
                                transform:
                                    'translate3d(calc(var(--px, 0px) * -0.55), calc(var(--py, 0px) * -0.45), 0) rotate(-4.5deg)',
                            }}
                            className="absolute top-6 left-0 w-[230px] lg:w-[248px] z-0 will-change-transform"
                            aria-hidden="true"
                        >
                            <div className="kreviora-scale-in kreviora-delay-2">
                                <div className="kreviora-float-c relative overflow-hidden rounded-lg border border-light-outline-variant bg-white/95 p-4 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.16)] space-y-2.5">
                                    <div
                                        className="kreviora-scan-line pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-teal/15 to-transparent"
                                    />
                                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant">
                                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-deep-navy truncate">
                                            <span className="material-symbols-outlined text-[14px] text-teal-ink">picture_as_pdf</span>
                                            catalogue-2026.pdf
                                        </span>
                                    </div>
                                    <div className="space-y-1.5">
                                        <div className="h-2 w-4/5 rounded-sm bg-deep-navy/15" />
                                        <div className="h-2 w-full rounded-sm bg-deep-navy/10" />
                                        <div className="h-2 w-3/4 rounded-sm bg-teal/25" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                                        <div className="h-10 rounded bg-light-surface-dim border border-light-outline-variant" />
                                        <div className="h-10 rounded bg-teal-tint border border-teal/25" />
                                    </div>
                                    <div className="space-y-1">
                                        <div className="h-1.5 w-full rounded-sm bg-deep-navy/10" />
                                        <div className="h-1.5 w-2/3 rounded-sm bg-deep-navy/10" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* BACK-RIGHT PLANE: Tilted Design Blueprint / Token Sheet */}
                        <div
                            style={{
                                transform:
                                    'translate3d(calc(var(--px, 0px) * 0.55), calc(var(--py, 0px) * 0.45), 0) rotate(3.8deg)',
                            }}
                            className="absolute bottom-8 right-0 w-[225px] lg:w-[244px] z-0 will-change-transform"
                            aria-hidden="true"
                        >
                            <div className="kreviora-scale-in kreviora-delay-3">
                                <div className="kreviora-float-b rounded-lg border border-light-outline-variant bg-white/95 p-4 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.16)] space-y-3">
                                    <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
                                        <span className="font-mono text-[10px] uppercase tracking-wider text-teal-ink">Design Tokens</span>
                                        <span className="font-mono text-[10px] text-light-on-surface-variant">{theme.fontCategory}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="w-7 h-7 rounded-full border border-black/10 transition-colors duration-300" style={{ backgroundColor: theme.bgCanvas }} />
                                        <span className="w-7 h-7 rounded-full border border-black/10 transition-colors duration-300" style={{ backgroundColor: theme.accentSoft }} />
                                        <span className="w-7 h-7 rounded-full border border-black/10 transition-colors duration-300" style={{ backgroundColor: theme.accentPrimary }} />
                                        <span className="w-7 h-7 rounded-full border border-black/10 transition-colors duration-300" style={{ backgroundColor: theme.textPrimary }} />
                                    </div>
                                    <div className="space-y-1.5 pt-1">
                                        <div className="h-3 w-full rounded-sm bg-light-surface-dim border border-light-outline-variant" />
                                        <div className="grid grid-cols-3 gap-1.5">
                                            <div className="h-8 rounded-sm border border-light-outline-variant" style={{ backgroundColor: theme.bgAlt }} />
                                            <div className="h-8 rounded-sm border border-light-outline-variant" style={{ backgroundColor: theme.bgAlt }} />
                                            <div className="h-8 rounded-sm border border-light-outline-variant" style={{ backgroundColor: theme.bgAlt }} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* DOMINANT MID PLANE: Centered wrapper lifted slightly so bottom-left floating chip straddles frame corner cleanly */}
                        <div className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[82%] lg:w-[80%] z-10">
                            <div
                                style={{
                                    transform:
                                        'translate3d(calc(var(--px, 0px) * 0.28), calc(var(--py, 0px) * 0.22), 0)',
                                }}
                                className="will-change-transform"
                            >
                                <div className="kreviora-scale-in kreviora-delay-1 rounded-xl overflow-hidden border border-deep-navy/15 bg-white shadow-[0_32px_70px_-20px_rgba(15,23,42,0.28)]">
                                {/* Browser Header Chrome */}
                                <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-light-surface-container-low border-b border-light-outline-variant">
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                                    </div>
                                    <span className="font-mono text-[11px] text-light-on-surface-variant truncate">
                                        northbridge.kreviora.site
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-teal-tint border border-teal/35 font-mono text-[10px] font-medium text-teal-ink shrink-0">
                                        <span className="w-1.5 h-1.5 rounded-full bg-teal" aria-hidden="true" />
                                        Live preview
                                    </span>
                                </div>

                                {/* Isolated Live-Morphing Customer Preview Surface */}
                                <div
                                    className="public-site-root p-4 lg:p-5 space-y-3.5 transition-colors duration-300"
                                    style={{
                                        backgroundColor: theme.bgCanvas,
                                        color: theme.textPrimary,
                                        fontFamily: theme.fontBody,
                                    }}
                                >
                                    <div className="aspect-[16/9.4] w-full overflow-hidden rounded-lg border transition-colors duration-300" style={{ borderColor: theme.borderSubtle }}>
                                        <img
                                            src="/images/examples/northbridge-roasters.png"
                                            alt="Northbridge Roasters sample website hero generated by KREVIORA"
                                            className="h-full w-full object-cover object-center"
                                        />
                                    </div>

                                    <div className={`flex ${activeDir.heroVariant === 'centered-typographic' ? 'flex-col items-center text-center' : 'flex-row items-end justify-between'} gap-3 transition-all duration-300`}>
                                        <div className="space-y-1 min-w-0">
                                            <p
                                                className="font-mono text-[10px] uppercase tracking-wider transition-colors duration-300"
                                                style={{ color: theme.accentPrimary }}
                                            >
                                                {theme.name} · {activeDir.heroVariant}
                                            </p>
                                            <h2
                                                className="text-[18px] lg:text-[20px] leading-snug font-bold transition-colors duration-300"
                                                style={{ fontFamily: theme.fontHeading, color: theme.textPrimary }}
                                            >
                                                {activeDir.headline}
                                            </h2>
                                            <p
                                                className="text-[12px] leading-relaxed transition-colors duration-300"
                                                style={{ color: theme.textSecondary }}
                                            >
                                                {activeDir.subcopy}
                                            </p>
                                        </div>
                                        <span
                                            className={`shrink-0 inline-flex items-center px-3.5 py-2 text-[11px] font-semibold transition-all duration-300 ${theme.radiusButton}`}
                                            style={{ backgroundColor: theme.accentPrimary, color: theme.accentText }}
                                        >
                                            {activeDir.cta}
                                        </span>
                                    </div>
                                </div>
                                </div>
                            </div>
                        </div>

                        {/* FOREGROUND FLOATING CARD 1 — Outer Top-Right (Blueprint Indicator; parallax separated from entrance and float) */}
                        <div
                            style={{
                                transform:
                                    'translate3d(calc(var(--px, 0px) * 1.0), calc(var(--py, 0px) * -0.85), 0)',
                            }}
                            className="absolute top-1 right-0 lg:right-2 z-20 will-change-transform"
                        >
                            <div className="kreviora-fade-up kreviora-delay-4">
                                <div className="kreviora-float-a rounded-lg border border-deep-navy bg-deep-navy text-white px-3.5 py-2.5 shadow-[0_18px_36px_-10px_rgba(15,23,42,0.34)] flex items-center gap-2.5">
                                    <span className="w-8 h-8 rounded bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                                        <span className="material-symbols-outlined text-[17px] text-mint" aria-hidden="true">auto_awesome_mosaic</span>
                                    </span>
                                    <div>
                                        <p className="font-mono text-[10px] uppercase tracking-wider text-mint">Creative Direction</p>
                                        <p className="font-label text-[12px] font-medium text-white whitespace-nowrap">
                                            {activeDir.themeId} · {activeDir.offeringsVariant}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* FOREGROUND FLOATING CARD 2 — Outer Bottom-Left (straddles lower frame border, clear of preview subtitle) */}
                        <div
                            style={{
                                transform:
                                    'translate3d(calc(var(--px, 0px) * -0.95), calc(var(--py, 0px) * 0.85), 0)',
                            }}
                            className="absolute bottom-1 left-0 lg:left-2 z-20 will-change-transform"
                        >
                            <div className="kreviora-fade-up kreviora-delay-5">
                                <div className="kreviora-float-b rounded-lg border border-light-outline-variant bg-white/98 backdrop-blur-sm px-4 py-3 shadow-[0_18px_38px_-12px_rgba(15,23,42,0.2)] flex items-center gap-3 min-w-[218px]">
                                    <span className="w-9 h-9 rounded-full bg-teal-tint border border-teal/35 flex items-center justify-center shrink-0">
                                        <span className="material-symbols-outlined text-[18px] text-teal-ink" aria-hidden="true">fact_check</span>
                                    </span>
                                    <div>
                                        <p className="font-title text-[12px] font-semibold text-deep-navy">Source facts verified</p>
                                        <p className="font-mono text-[10px] text-light-on-surface-variant">Identity · Hours · Catalogue</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Interactive Direction Switcher Strip (Desktop + Mobile) */}
                    <div className="mt-5 sm:mt-4 flex flex-wrap items-center justify-center lg:justify-end gap-2 relative z-20" role="tablist" aria-label="Preview creative direction">
                        <span className="font-mono text-[11px] text-light-on-surface-variant mr-1 hidden sm:inline">
                            Try direction:
                        </span>
                        {HERO_DIRECTIONS.map((dir, idx) => {
                            const active = idx === activeDirIdx;
                            return (
                                <button
                                    key={dir.themeId}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => setActiveDirIdx(idx)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-[12px] font-medium border transition-all duration-200 ${
                                        active
                                            ? 'bg-deep-navy text-white border-deep-navy shadow-sm'
                                            : 'bg-white text-light-on-surface-variant border-light-outline-variant hover:border-deep-navy/40 hover:text-deep-navy'
                                    }`}
                                >
                                    <span
                                        className="w-2 h-2 rounded-full border border-black/15"
                                        style={{ backgroundColor: WEBSITE_THEMES[dir.themeId].accentPrimary }}
                                        aria-hidden="true"
                                    />
                                    {dir.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Mobile Focused Live Canvas (< sm) */}
                    <div className="sm:hidden mt-4 space-y-3">
                        <div className="rounded-xl overflow-hidden border border-deep-navy/15 bg-white shadow-[0_20px_48px_-18px_rgba(15,23,42,0.22)]">
                            <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-light-surface-container-low border-b border-light-outline-variant">
                                <span className="font-mono text-[11px] text-deep-navy truncate">northbridge.kreviora.site</span>
                                <span className="font-mono text-[10px] text-teal-ink shrink-0">{activeDir.themeId}</span>
                            </div>
                            <div className="public-site-root p-3.5 space-y-3 transition-colors duration-300" style={{ backgroundColor: theme.bgCanvas, color: theme.textPrimary }}>
                                <div className="aspect-[16/10] rounded-lg overflow-hidden border" style={{ borderColor: theme.borderSubtle }}>
                                    <img
                                        src="/images/examples/northbridge-roasters.png"
                                        alt="Northbridge Roasters sample preview"
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <h2 className="text-[17px] leading-snug font-bold" style={{ fontFamily: theme.fontHeading }}>
                                        {activeDir.headline}
                                    </h2>
                                    <p className="text-[12px]" style={{ color: theme.textSecondary }}>
                                        {activeDir.subcopy}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <div className="rounded-lg border border-light-outline-variant bg-white px-3 py-2.5 flex items-center gap-2">
                                <span className="material-symbols-outlined text-[16px] text-teal-ink shrink-0" aria-hidden="true">fact_check</span>
                                <span className="font-label text-[11px] font-semibold text-deep-navy truncate">Facts verified</span>
                            </div>
                            <div className="rounded-lg border border-deep-navy bg-deep-navy text-white px-3 py-2.5 flex items-center gap-2">
                                <span className="material-symbols-outlined text-[16px] text-mint shrink-0" aria-hidden="true">auto_awesome_mosaic</span>
                                <span className="font-mono text-[10px] truncate">{activeDir.heroVariant}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
