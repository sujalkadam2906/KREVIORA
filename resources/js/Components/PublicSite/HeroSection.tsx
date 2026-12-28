import React from 'react';
import { CtaStyle, HeroVariant, ThemeTokens } from '@/types/theme';
import { SplitLayout } from '@/Components/Layout/SplitLayout';
import { Container } from '@/Components/Layout/Container';
import { ImageCard } from '@/Components/Layout/ImageCard';
import { useScrollReveal } from '@/lib/motion';

interface HeroSectionProps {
    variant: HeroVariant;
    tokens: ThemeTokens;
    isMobile: boolean;
    isTablet?: boolean;
    headline: string;
    subheadline: string;
    heroBadge: string;
    heroImage: string | null;
    heroFitClass?: string;
    heroPosClass?: string;
    ctaLabel: string;
    ctaTarget: string;
    ctaStyle: CtaStyle;
    brandName: string;
    city?: string | null;
    category?: string | null;
    phone?: string | null;
    operatingHours?: string | null;
    composition?: {
        layout?: 'split' | 'stacked' | 'asymmetric' | 'full-bleed' | 'layered';
        column_proportion?: string;
        alignment?: 'left' | 'center' | 'right';
        image_placement?: 'left' | 'right' | 'center' | 'full' | 'background';
        content_density?: 'sparse' | 'normal' | 'dense';
        animation?: { entrance?: 'fade' | 'slide-up' | 'scale-up' | 'none'; stagger?: boolean; delay_ms?: number };
        emphasis?: 'high' | 'medium' | 'low';
    };
    motion?: {
        entrance_animation?: 'fade-in' | 'slide-up' | 'scale-up' | 'none';
        scroll_reveal?: boolean;
        hover_lift?: boolean;
    };
    onSelectSection?: (section: string) => void;
}

function resolveCtaRadius(style: CtaStyle, fallbackRadius: string): string {
    if (style === 'pill') return 'rounded-full';
    if (style === 'sharp') return 'rounded-none';
    return fallbackRadius;
}

export default function HeroSection({
    variant,
    tokens,
    isMobile,
    isTablet,
    headline,
    subheadline,
    heroBadge,
    heroImage,
    heroFitClass = 'object-cover',
    heroPosClass = 'object-center',
    ctaLabel,
    ctaTarget,
    ctaStyle,
    brandName,
    city,
    category,
    phone,
    operatingHours,
    composition,
    motion,
    onSelectSection,
}: HeroSectionProps) {
    const ctaRadius = resolveCtaRadius(ctaStyle, tokens.radiusButton);
    const handleImageClick = onSelectSection ? () => onSelectSection('Hero') : undefined;

    const compAlign = composition?.alignment ?? 'left';
    const compImagePlacement = composition?.image_placement ?? (heroImage ? 'right' : 'center');
    const compAnimation = composition?.animation ?? { entrance: 'fade', stagger: true, delay_ms: 0 };
    const compEmphasis = composition?.emphasis ?? 'high';
    const motionHoverLift = motion?.hover_lift ?? true;
    const reduced =
        typeof window !== 'undefined' && window.matchMedia
            ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
            : false;

    const textCls =
        compAlign === 'center'
            ? 'text-center sm:text-center'
            : compAlign === 'right'
                ? 'text-right sm:text-right'
                : 'text-left sm:text-left';

    const headingSize = isMobile ? 'text-3xl' : 'text-4xl sm:text-5xl lg:text-6xl';
    const subSize = isMobile ? 'text-base' : 'text-lg sm:text-xl';

    const crop = heroPosClass === 'object-top' ? 'top' : heroPosClass === 'object-bottom' ? 'bottom' : 'center';

    const { cls: revealCls, style: revealStyle, ref: revealRef } = useScrollReveal({
        entrance: compAnimation.entrance as any,
        delayMs: compAnimation.delay_ms ?? 0,
        once: true,
    });

    const sectionStyle = reduced ? {} : revealStyle;

    // ------------------------------------------------------------
    // 1. FULL-BLEED OVERLAY (luxury editorial, atmospheric dining)
    // ------------------------------------------------------------
    if (variant === 'full-bleed-overlay' && heroImage) {
        return (
            <section
                ref={revealRef}
                data-hero-variant="full-bleed-overlay"
                data-emphasis={compEmphasis}
                className={`relative w-full overflow-hidden ${isMobile ? 'min-h-[420px]' : 'min-h-[560px] sm:min-h-[640px]'}`}
                style={sectionStyle}
            >
                <ImageCard
                    src={heroImage}
                    alt={`${brandName} showcase`}
                    aspectRatio="16:9"
                    crop={crop as any}
                    height={isMobile ? 'h-[420px]' : 'h-[560px] sm:h-[640px]'}
                    hoverLift={false}
                    rounded="none"
                    border={false}
                    loading="eager"
                    style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                    } as React.CSSProperties}
                />
                <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(to bottom, rgba(10, 12, 16, 0.25) 0%, rgba(10, 12, 16, 0.55) 45%, rgba(10, 12, 16, 0.85) 100%)' }} />
                <div className="relative z-10 w-full">
                    <Container maxWidth="wide">
                        <div className={`mx-auto max-w-3xl space-y-6 ${textCls}`}>
                            {heroBadge && (
                                <span className="inline-block px-3.5 py-1.5 rounded-md text-xs font-semibold tracking-widest uppercase leading-snug bg-white/15 backdrop-blur-sm border border-white/25 text-white">
                                    {heroBadge}
                                </span>
                            )}
                            <h1 style={{ fontFamily: tokens.fontHeading }} className={`${headingSize} font-bold tracking-tight leading-[1.1] [text-wrap:balance] text-white ${revealCls}`}>
                                {headline}
                            </h1>
                            {subheadline && (
                                <p className={`${subSize} text-white/90 leading-relaxed max-w-2xl ${compAlign === 'center' ? 'mx-auto' : ''} ${revealCls}`}>
                                    {subheadline}
                                </p>
                            )}
                            <div className="flex flex-wrap items-center justify-start gap-4 pt-4">
                                <a href={ctaTarget} className={`px-7 py-3.5 text-sm font-semibold transition-transform duration-150 hover:opacity-95 active:scale-95 ${tokens.buttonPrimaryClass} ${ctaRadius}`}>
                                    {ctaLabel}
                                </a>
                                <a href="#story" className={`px-6 py-3.5 text-sm font-medium border border-white/40 text-white hover:bg-white/10 transition-colors ${ctaRadius}`}>
                                    Learn More
                                </a>
                            </div>
                        </div>
                    </Container>
                </div>
            </section>
        );
    }

    // ------------------------------------------------------------
    // 2. SHOWCASE FRAME (product-led, artisan)
    // ------------------------------------------------------------
    if (variant === 'showcase-frame') {
        return (
            <section
                ref={revealRef}
                data-hero-variant="showcase-frame"
                data-emphasis={compEmphasis}
                className={`relative overflow-hidden ${isMobile ? 'px-4 py-12' : 'px-6 pt-16 pb-20 sm:px-12 sm:pt-24 sm:pb-28'}`}
                style={sectionStyle}
            >
                <Container maxWidth="wide">
                    <div className="mx-auto max-w-6xl space-y-10">
                        <div className={`mx-auto max-w-3xl space-y-6 ${textCls}`}>
                            {heroBadge && (
                                <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase ${tokens.badgeClass}`}>
                                    <span>{heroBadge}</span>
                                </div>
                            )}
                            <h1 style={{ fontFamily: tokens.fontHeading }} className={`${headingSize} font-bold tracking-tight leading-[1.12] [text-wrap:balance] ${revealCls}`}>
                                {headline}
                            </h1>
                            {subheadline && (
                                <p className={`${subSize} leading-relaxed max-w-2xl ${compAlign === 'center' ? 'mx-auto' : ''} ${revealCls}`} style={{ color: tokens.textSecondary }}>
                                    {subheadline}
                                </p>
                            )}
                            <div className="flex flex-wrap items-center justify-start gap-4 pt-4">
                                <a href={ctaTarget} className={`px-7 py-3.5 text-sm font-semibold transition-transform duration-150 active:scale-95 ${tokens.buttonPrimaryClass} ${ctaRadius}`}>
                                    {ctaLabel}
                                </a>
                                <a href="#contact" className={`px-6 py-3.5 text-sm font-medium transition-colors ${tokens.buttonSecondaryClass} ${ctaRadius}`}>
                                    Visit &amp; Hours
                                </a>
                            </div>
                        </div>
                        {heroImage && (
                            <div className="mt-10 overflow-hidden relative">
                                <div className={`relative overflow-hidden ${tokens.radiusCard} ${tokens.shadowElevated} border`} style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface }}>
                                    <ImageCard
                                        src={heroImage}
                                        alt={`${brandName} featured showcase`}
                                        aspectRatio="3:2"
                                        crop={crop as any}
                                        height={isMobile ? 'h-60' : 'h-[380px] sm:h-[460px]'}
                                        hoverLift={motionHoverLift}
                                        rounded={tokens.radiusCard}
                                        border
                                        loading="eager"
                                        style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface } as React.CSSProperties}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </Container>
            </section>
        );
    }

    // ------------------------------------------------------------
    // 3. CENTERED TYPOGRAPHIC (typography-led, modern B2B)
    // ------------------------------------------------------------
    if (variant === 'centered-typographic') {
        return (
            <section
                ref={revealRef}
                data-hero-variant="centered-typographic"
                data-emphasis={compEmphasis}
                className={`relative overflow-hidden border-b ${isMobile ? 'px-4 py-14' : 'px-6 py-20 sm:px-12 sm:py-28'}`}
                style={{ borderColor: tokens.borderSubtle, ...sectionStyle }}
            >
                <Container maxWidth="wide">
                    <div className="mx-auto max-w-4xl text-center space-y-8">
                        {heroBadge && (
                            <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase ${tokens.badgeClass}`}>
                                <span>{heroBadge}</span>
                            </div>
                        )}
                        <h1 style={{ fontFamily: tokens.fontHeading }} className={`${headingSize} font-bold tracking-tight leading-[1.1] [text-wrap:balance] ${revealCls}`}>
                            {headline}
                        </h1>
                        {subheadline && (
                            <p className={`${subSize} leading-relaxed max-w-2xl mx-auto ${revealCls}`} style={{ color: tokens.textSecondary }}>
                                {subheadline}
                            </p>
                        )}
                        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                            <a href={ctaTarget} className={`px-7 py-3.5 text-sm font-semibold transition-transform duration-150 active:scale-95 ${tokens.buttonPrimaryClass} ${ctaRadius}`}>
                                {ctaLabel}
                            </a>
                            <a href="#offerings" className={`px-6 py-3.5 text-sm font-medium transition-colors ${tokens.buttonSecondaryClass} ${ctaRadius}`}>
                                Explore Capabilities
                            </a>
                        </div>
                        {heroImage && (
                            <div className="mt-12 overflow-hidden relative">
                                <div className={`overflow-hidden ${tokens.radiusCard} ${tokens.shadowElevated} border mx-auto max-w-[560px]`} style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface }}>
                                    <ImageCard
                                        src={heroImage}
                                        alt={`${brandName} overview`}
                                        aspectRatio="4:3"
                                        crop="center"
                                        height={isMobile ? 'h-52' : 'h-80 sm:h-96'}
                                        hoverLift={motionHoverLift}
                                        rounded={tokens.radiusCard}
                                        border
                                        loading="eager"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </Container>
            </section>
        );
    }

    // ------------------------------------------------------------
    // 4. MINIMAL B2B (technical authority, info panel)
    // ------------------------------------------------------------
    if (variant === 'minimal-b2b') {
        return (
            <section
                ref={revealRef}
                data-hero-variant="minimal-b2b"
                data-emphasis={compEmphasis}
                className={`relative border-b ${isMobile ? 'px-4 py-12' : 'px-6 py-16 sm:px-12 sm:py-24'}`}
                style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface, ...sectionStyle }}
            >
                <Container maxWidth="wide">
                    <div className={`mx-auto max-w-7xl grid gap-10 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-12 lg:items-start'}`}>
                        <div className={`${isMobile ? 'col-span-1 space-y-6' : 'lg:col-span-8 space-y-6'} ${textCls}`}>
                            {heroBadge && (
                                <p className="font-mono text-xs uppercase tracking-widest font-semibold" style={{ color: tokens.accentPrimary }}>
                                    {heroBadge}
                                </p>
                            )}
                            <h1 style={{ fontFamily: tokens.fontHeading }} className={`${headingSize} font-bold tracking-tight leading-[1.12] [text-wrap:balance] ${revealCls}`}>
                                {headline}
                            </h1>
                            {subheadline && (
                                <p className={`${subSize} leading-relaxed max-w-2xl ${revealCls}`} style={{ color: tokens.textSecondary }}>
                                    {subheadline}
                                </p>
                            )}
                            <div className="flex flex-wrap items-center gap-4 pt-4">
                                <a href={ctaTarget} className={`px-7 py-3.5 text-sm font-semibold transition-colors ${tokens.buttonPrimaryClass} ${ctaRadius}`}>
                                    {ctaLabel}
                                </a>
                                <a href="#offerings" className={`px-6 py-3.5 text-sm font-medium transition-colors ${tokens.buttonSecondaryClass} ${ctaRadius}`}>
                                    View Capabilities
                                </a>
                            </div>
                        </div>
                        <aside className={`${isMobile ? 'col-span-1 mt-8 sm:mt-0' : 'lg:col-span-4'} p-6 border ${tokens.radiusCard} space-y-4`} style={{ backgroundColor: tokens.bgCanvas, borderColor: tokens.borderSubtle }}>
                            <p className="font-mono text-xs uppercase tracking-wider font-semibold" style={{ color: tokens.textMuted }}>
                                Business Overview
                            </p>
                            <dl className="space-y-3 text-sm divide-y" style={{ borderColor: tokens.borderSubtle }}>
                                {category && (
                                    <div className="pt-2 first:pt-0">
                                        <dt className="text-xs uppercase tracking-wide" style={{ color: tokens.textMuted }}>
                                            Sector
                                        </dt>
                                        <dd className="font-semibold mt-0.5">{category}</dd>
                                    </div>
                                )}
                                {city && (
                                    <div className="pt-2">
                                        <dt className="text-xs uppercase tracking-wide" style={{ color: tokens.textMuted }}>
                                            Location
                                        </dt>
                                        <dd className="font-semibold mt-0.5">{city}</dd>
                                    </div>
                                )}
                                {phone && (
                                    <div className="pt-2">
                                        <dt className="text-xs uppercase tracking-wide" style={{ color: tokens.textMuted }}>
                                            Direct Line
                                        </dt>
                                        <dd className="font-mono font-semibold mt-0.5">{phone}</dd>
                                    </div>
                                )}
                                {operatingHours && (
                                    <div className="pt-2">
                                        <dt className="text-xs uppercase tracking-wide" style={{ color: tokens.textMuted }}>
                                            Operating Hours
                                        </dt>
                                        <dd className="font-medium mt-0.5">{operatingHours}</dd>
                                    </div>
                                )}
                            </dl>
                        </aside>
                    </div>
                </Container>
            </section>
        );
    }

    // ------------------------------------------------------------
    // 5. SPLIT EDITORIAL (default / backward-compatible)
    // ------------------------------------------------------------
    return (
        <section
            ref={revealRef}
            data-hero-variant="split-editorial"
            data-emphasis={compEmphasis}
            className={`relative overflow-hidden ${isMobile ? 'px-4 py-12' : 'px-6 pt-16 pb-20 sm:px-12 sm:pt-24 sm:pb-28'}`}
            style={sectionStyle}
        >
            <Container maxWidth="wide">
                <SplitLayout
                    columnProportion={composition?.column_proportion ?? 'lg:col-span-7'}
                    visualProportion="lg:col-span-5"
                    reverse={compImagePlacement === 'left'}
                    align={compAlign}
                    gap="normal"
                >
                    <div className="space-y-6">
                        {heroBadge && (
                            <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase ${tokens.badgeClass}`}>
                                <span>{heroBadge}</span>
                            </div>
                        )}
                        <h1 style={{ fontFamily: tokens.fontHeading }} className={`${headingSize} font-bold tracking-tight leading-[1.14] [text-wrap:balance] ${revealCls}`}>
                            {headline}
                        </h1>
                        {subheadline && (
                            <p className={`${subSize} leading-relaxed max-w-2xl ${revealCls}`} style={{ color: tokens.textSecondary }}>
                                {subheadline}
                            </p>
                        )}
                        <div className="flex flex-wrap items-center gap-4 pt-4">
                            <a href={ctaTarget} className={`px-7 py-3.5 text-sm font-semibold transition-transform duration-150 active:scale-95 ${tokens.buttonPrimaryClass} ${ctaRadius}`}>
                                {ctaLabel}
                            </a>
                            <a href="#story" className={`px-6 py-3.5 text-sm font-medium transition-colors ${tokens.buttonSecondaryClass} ${ctaRadius}`}>
                                Learn More
                            </a>
                        </div>
                    </div>
                    {heroImage && (
                        <div className="relative">
                            <div className={`overflow-hidden ${tokens.radiusCard} ${tokens.shadowElevated} border`} style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface }}>
                                <ImageCard
                                    src={heroImage}
                                    alt={`${brandName} showcase`}
                                    aspectRatio="3:2"
                                    crop={crop as any}
                                    height={isMobile ? 'h-60' : 'h-80 sm:h-96'}
                                    hoverLift={motionHoverLift}
                                    rounded={tokens.radiusCard}
                                    border
                                    loading="eager"
                                    style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface } as React.CSSProperties}
                                />
                            </div>
                        </div>
                    )}
                </SplitLayout>
            </Container>
        </section>
    );
}
