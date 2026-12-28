import React from 'react';
import { StoryVariant, ThemeTokens } from '@/types/theme';
import { SplitLayout } from '@/Components/Layout/SplitLayout';
import { Container } from '@/Components/Layout/Container';
import { ImageCard } from '@/Components/Layout/ImageCard';
import { useStaggerChildren, useHoverLift } from '@/lib/motion';

interface StorySectionProps {
    variant: StoryVariant;
    tokens: ThemeTokens;
    isMobile: boolean;
    isTablet?: boolean;
    storyTitle: string;
    storyBody: string;
    subheading?: string;
    founderName?: string | null;
    founderImageUrl?: string | null;
    foundedYear?: string | null;
    statsStrip?: Array<{ label: string; value: string }>;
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
}

export default function StorySection({
    variant,
    tokens,
    isMobile,
    isTablet,
    storyTitle,
    storyBody,
    subheading,
    founderName,
    founderImageUrl,
    foundedYear,
    statsStrip = [],
    composition,
    motion,
}: StorySectionProps) {
    if (!storyBody && !storyTitle) return null;

    const compAlign = composition?.alignment ?? 'left';
    const compImagePlacement = composition?.image_placement ?? (founderImageUrl ? 'right' : 'center');
    const compAnimation = composition?.animation ?? { entrance: 'slide-up', stagger: false, delay_ms: 200 };
    const compEmphasis = composition?.emphasis ?? 'medium';
    const motionHoverLift = motion?.hover_lift ?? true;
    const reduced =
        typeof window !== 'undefined' && window.matchMedia
            ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
            : false;
    const hoverLiftCls = useHoverLift(motionHoverLift && !reduced);
    const revealDelay = compAnimation.delay_ms ?? 120;

    const textCls =
        compAlign === 'center'
            ? 'text-center sm:text-center'
            : compAlign === 'right'
                ? 'text-right sm:text-right'
                : 'text-left sm:text-left';

    // ------------------------------------------------------------
    // 1. EDITORIAL PULLQUOTE (luxury, refined)
    // ------------------------------------------------------------
    if (variant === 'editorial-pullquote') {
        return (
            <section
                id="story"
                data-story-variant="editorial-pullquote"
                data-emphasis={compEmphasis}
                className={`relative ${isMobile ? 'px-4 py-14' : 'px-6 py-20 sm:px-12 sm:py-28'} border-y`}
                style={{ backgroundColor: tokens.bgAlt, borderColor: tokens.borderSubtle }}
            >
                <Container maxWidth="wide">
                    <div className="mx-auto max-w-6xl space-y-10">
                        <div
                            className={`grid gap-10 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-12 lg:items-start'} ${textCls}`}
                        >
                            <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-5'} space-y-4`}>
                                {foundedYear && (
                                    <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: tokens.accentPrimary }}>
                                        Est. {foundedYear}
                                    </p>
                                )}
                                <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold leading-tight`}>
                                    {storyTitle}
                                </h2>
                                {subheading && (
                                    <p style={{ fontFamily: tokens.fontHeading, color: tokens.textSecondary }} className="text-lg italic leading-relaxed border-l-2 pl-4">
                                        {subheading}
                                    </p>
                                )}
                            </div>
                            <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-7'} space-y-6`}>
                                <p className="text-base sm:text-lg leading-relaxed whitespace-pre-line" style={{ color: tokens.textSecondary }}>
                                    {storyBody}
                                </p>
                                {founderName && (
                                    <p className="text-sm font-semibold pt-2" style={{ color: tokens.textPrimary }}>
                                        — {founderName}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </Container>
            </section>
        );
    }

    // ------------------------------------------------------------
    // 2. TIMELINE & STATS (structured, B2B)
    // ------------------------------------------------------------
    if (variant === 'timeline-stats') {
        return (
            <section
                id="story"
                data-story-variant="timeline-stats"
                data-emphasis={compEmphasis}
                className={`relative ${isMobile ? 'px-4 py-14' : 'px-6 py-20 sm:px-12 sm:py-28'} border-y`}
                style={{ backgroundColor: tokens.bgAlt, borderColor: tokens.borderSubtle }}
            >
                <Container maxWidth="wide">
                    <div className="mx-auto max-w-7xl space-y-10">
                        <div className={`grid gap-8 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-12 lg:items-start'} ${textCls}`}>
                            <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-5'} space-y-3`}>
                                <p className="font-mono text-xs uppercase tracking-widest font-semibold" style={{ color: tokens.accentPrimary }}>
                                    Background
                                </p>
                                <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                    {storyTitle}
                                </h2>
                            </div>
                            <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-7'} space-y-6`}>
                                <p className="text-base leading-relaxed whitespace-pre-line" style={{ color: tokens.textSecondary }}>
                                    {storyBody}
                                </p>
                                {statsStrip.length > 0 && (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t" style={{ borderColor: tokens.borderSubtle }}>
                                        {statsStrip.map((stat, idx) => (
                                            <div
                                                key={idx}
                                                className={`p-4 border ${tokens.radiusCard} ${hoverLiftCls}`}
                                                style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                                            >
                                                <p className="text-xs uppercase tracking-wide" style={{ color: tokens.textMuted }}>
                                                    {stat.label}
                                                </p>
                                                <p className="text-xl font-bold mt-1">{stat.value}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </Container>
            </section>
        );
    }

    // ------------------------------------------------------------
    // 3. FOUNDER SPLIT (default / artisan) - image + story side by side
    // ------------------------------------------------------------
    return (
        <section
            id="story"
            data-story-variant="founder-split"
            data-emphasis={compEmphasis}
            className={`relative ${isMobile ? 'px-4 py-14' : 'px-6 py-20 sm:px-12 sm:py-28'} border-y`}
            style={{ backgroundColor: tokens.bgAlt, borderColor: tokens.borderSubtle }}
        >
            <Container maxWidth="wide">
                <div className="mx-auto max-w-6xl space-y-10">
                    <SplitLayout
                        columnProportion={composition?.column_proportion ?? (founderImageUrl ? 'lg:col-span-7' : 'lg:col-span-10')}
                        visualProportion={founderImageUrl ? 'lg:col-span-5' : 'lg:col-span-2'}
                        reverse={compImagePlacement === 'left'}
                        align={compAlign}
                        gap="normal"
                    >
                        <div className="space-y-5">
                            {foundedYear && (
                                <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${tokens.badgeClass}`}>
                                    Since {foundedYear}
                                </span>
                            )}
                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                {storyTitle}
                            </h2>
                            <p className="text-base sm:text-lg leading-relaxed whitespace-pre-line" style={{ color: tokens.textSecondary }}>
                                {storyBody}
                            </p>
                        </div>
                        {founderImageUrl && (
                            <div className="relative">
                                <div className={`overflow-hidden ${tokens.radiusCard} ${tokens.shadowCard} border`} style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface }}>
                                    <ImageCard
                                        src={founderImageUrl}
                                        alt={founderName || storyTitle}
                                        aspectRatio="4:3"
                                        crop="top"
                                        height={isMobile ? 'h-64' : 'h-72'}
                                        hoverLift={motionHoverLift}
                                        rounded={tokens.radiusCard}
                                        border
                                        loading="lazy"
                                        style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface } as React.CSSProperties}
                                    />
                                    {founderName && (
                                        <div className="px-4 py-3 border-t text-sm font-semibold" style={{ borderColor: tokens.borderSubtle }}>
                                            {founderName}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </SplitLayout>
                </div>
            </Container>
        </section>
    );
}
