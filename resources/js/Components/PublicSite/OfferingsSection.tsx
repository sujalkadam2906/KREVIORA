import React from 'react';
import { OfferingsVariant, ThemeTokens } from '@/types/theme';
import { SplitLayout } from '@/Components/Layout/SplitLayout';
import { Container } from '@/Components/Layout/Container';
import { ImageCard } from '@/Components/Layout/ImageCard';
import { FeatureCard } from '@/Components/Layout/FeatureCard';
import { AsymmetricGrid } from '@/Components/Layout/AsymmetricGrid';
import { useStaggerChildren, useHoverLift } from '@/lib/motion';

export interface OfferingItemData {
    title: string;
    desc: string;
    badge?: string;
    features?: string[];
    image?: string | null;
}

interface OfferingsSectionProps {
    variant: OfferingsVariant;
    sectionTitle: string;
    tokens: ThemeTokens;
    isMobile: boolean;
    isTablet?: boolean;
    offerings: OfferingItemData[];
    /** Composition instructions from the blueprint. */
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

export default function OfferingsSection({
    variant,
    sectionTitle,
    tokens,
    isMobile,
    isTablet,
    offerings,
    composition,
    motion,
}: OfferingsSectionProps) {
    if (!offerings || offerings.length === 0) return null;

    const compAlign = composition?.alignment ?? 'left';
    const compAnimation = composition?.animation ?? { entrance: 'fade', stagger: true, delay_ms: 160 };
    const compEmphasis = composition?.emphasis ?? 'high';
    const motionHoverLift = motion?.hover_lift ?? true;
    const reduced =
        typeof window !== 'undefined' && window.matchMedia
            ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
            : false;
    const hoverLiftCls = useHoverLift(motionHoverLift && !reduced);
    const staggerItems = useStaggerChildren({
        count: offerings.length,
        entrance: (compAnimation.entrance as any) ?? 'fade',
        baseDelayMs: 80,
        maxDelayMs: 500,
    });

    const textCls =
        compAlign === 'center'
            ? 'text-center sm:text-center'
            : compAlign === 'right'
                ? 'text-right sm:text-right'
                : 'text-left sm:text-left';

    const displayTitle =
        sectionTitle === 'Accommodations'
            ? 'Guest Accommodations & Suites'
            : sectionTitle;

    // ------------------------------------------------------------
    // 1. MENU GRID (bakery / restaurant) - image + text rows
    // ------------------------------------------------------------
    if (variant === 'menu-grid') {
        return (
            <section
                id="offerings"
                data-offerings-variant="menu-grid"
                data-emphasis={compEmphasis}
                className={`relative ${isMobile ? 'px-4 py-14' : 'px-6 py-20 sm:px-12 sm:py-28'} border-y`}
                style={{ borderColor: tokens.borderSubtle }}
            >
                <Container maxWidth="wide">
                    <div className="mx-auto max-w-6xl space-y-10">
                        <div
                            className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b pb-8 ${compAlign === 'center' ? 'justify-center' : ''}`}
                            style={{ borderColor: tokens.borderSubtle }}
                        >
                            <div className="space-y-1">
                                <p className="text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: tokens.accentPrimary }}>
                                    Curated Selection
                                </p>
                                <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                    {displayTitle}
                                </h2>
                            </div>
                            <span className="text-xs font-medium" style={{ color: tokens.textMuted }}>
                                {offerings.length} {offerings.length === 1 ? 'item' : 'items'}
                            </span>
                        </div>

                        <div className={`grid gap-x-10 gap-y-8 ${isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                            {offerings.map((item, idx) => {
                                const s = staggerItems[idx];
                                return (
                                    <article
                                        key={idx}
                                        className={`flex items-start gap-5 pb-8 border-b ${hoverLiftCls} ${s.cls}`}
                                        style={{ borderColor: tokens.borderSubtle, ...s.style }}
                                    >
                                        {item.image && (
                                            <ImageCard
                                                src={item.image}
                                                alt={item.title}
                                                aspectRatio="4:3"
                                                crop="center"
                                                height="h-48 sm:h-56"
                                                hoverLift={false}
                                                rounded={tokens.radiusCard}
                                                border
                                                style={{ borderColor: tokens.borderSubtle } as React.CSSProperties}
                                            />
                                        )}
                                        <div className="flex-1 min-w-0 space-y-2">
                                            <div className="flex items-baseline justify-between gap-3">
                                                <h3 style={{ fontFamily: tokens.fontHeading }} className="text-lg font-bold">
                                                    {item.title}
                                                </h3>
                                                {item.badge && (
                                                    <span className={`px-2.5 py-0.5 text-[11px] rounded-full shrink-0 ${tokens.badgeClass}`}>
                                                        {item.badge}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                {item.desc}
                                            </p>
                                            {item.features && item.features.length > 0 && (
                                                <p className="text-xs pt-1" style={{ color: tokens.textMuted }}>
                                                    {item.features.join(' · ')}
                                                </p>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                </Container>
            </section>
        );
    }

    // ------------------------------------------------------------
    // 2. SPEC TABLE (industrial manufacturing) - structured rows
    // ------------------------------------------------------------
    if (variant === 'spec-table') {
        return (
            <section
                id="offerings"
                data-offerings-variant="spec-table"
                data-emphasis={compEmphasis}
                className={`relative ${isMobile ? 'px-4 py-14' : 'px-6 py-20 sm:px-12 sm:py-28'}`}
            >
                <Container maxWidth="wide">
                    <div className="mx-auto max-w-7xl space-y-8">
                        <div className="space-y-2">
                            <p className="font-mono text-xs uppercase tracking-widest font-semibold" style={{ color: tokens.accentPrimary }}>
                                Capabilities &amp; Specifications
                            </p>
                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                {displayTitle}
                            </h2>
                        </div>

                        <div className={`border overflow-hidden ${tokens.radiusCard}`} style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface }}>
                            <div className="divide-y" style={{ borderColor: tokens.borderSubtle }}>
                                {offerings.map((item, idx) => {
                                    const s = staggerItems[idx];
                                    return (
                                        <div
                                            key={idx}
                                            className={`grid gap-4 p-5 sm:p-6 ${isMobile ? 'grid-cols-1' : 'md:grid-cols-12 md:items-start'} ${s.cls}`}
                                            style={{ ...s.style }}
                                        >
                                            <div className="md:col-span-1 font-mono text-xs font-semibold pt-1" style={{ color: tokens.accentPrimary }}>
                                                {String(idx + 1).padStart(2, '0')}
                                            </div>
                                            <div className="md:col-span-4 space-y-1">
                                                <h3 className="text-base font-bold">{item.title}</h3>
                                                {item.badge && (
                                                    <span className={`inline-block px-2 py-0.5 text-[11px] rounded ${tokens.badgeClass}`}>
                                                        {item.badge}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="md:col-span-7 space-y-2">
                                                <p className="text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                    {item.desc}
                                                </p>
                                                {item.features && item.features.length > 0 && (
                                                    <div className="flex flex-wrap gap-2 pt-1">
                                                        {item.features.map((feat, fIdx) => (
                                                            <span
                                                                key={fIdx}
                                                                className="px-2.5 py-0.5 text-xs font-mono border rounded"
                                                                style={{ borderColor: tokens.borderSubtle, color: tokens.textSecondary, backgroundColor: tokens.bgCanvas }}
                                                            >
                                                                {feat}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </Container>
            </section>
        );
    }

    // ------------------------------------------------------------
    // 3. CAPABILITY ROWS (tech / modern) - feature cards grid
    // ------------------------------------------------------------
    if (variant === 'capability-rows') {
        return (
            <section
                id="offerings"
                data-offerings-variant="capability-rows"
                data-emphasis={compEmphasis}
                className={`relative ${isMobile ? 'px-4 py-14' : 'px-6 py-20 sm:px-12 sm:py-28'}`}
            >
                <Container maxWidth="wide">
                    <div className="mx-auto max-w-6xl space-y-12">
                        <div className={`max-w-2xl space-y-2 ${compAlign === 'center' ? 'mx-auto' : ''}`}>
                            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: tokens.accentPrimary }}>
                                Platform Capabilities
                            </p>
                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                {displayTitle}
                            </h2>
                        </div>

                        <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
                            {offerings.map((item, idx) => {
                                const s = staggerItems[idx];
                                return (
                                    <article
                                        key={idx}
                                        className={`p-6 sm:p-8 flex flex-col justify-between gap-4 border rounded-xl ${hoverLiftCls} ${s.cls}`}
                                        style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface, ...s.style }}
                                    >
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between gap-3">
                                                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg font-mono text-xs font-bold" style={{ backgroundColor: tokens.accentSoft, color: tokens.accentPrimary }}>
                                                    {String(idx + 1).padStart(2, '0')}
                                                </span>
                                                {item.badge && (
                                                    <span className={`px-2.5 py-0.5 text-[11px] rounded-full ${tokens.badgeClass}`}>
                                                        {item.badge}
                                                    </span>
                                                )}
                                            </div>
                                            <h3 style={{ fontFamily: tokens.fontHeading }} className="text-xl font-bold">
                                                {item.title}
                                            </h3>
                                            <p className="text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                {item.desc}
                                            </p>
                                        </div>
                                        {item.features && item.features.length > 0 && (
                                            <ul className="flex flex-wrap gap-2 pt-3 border-t" style={{ borderColor: tokens.borderSubtle }}>
                                                {item.features.map((feat, fIdx) => (
                                                    <li
                                                        key={fIdx}
                                                        className="text-xs px-2.5 py-1 rounded-md font-medium"
                                                        style={{ backgroundColor: tokens.bgAlt, color: tokens.textSecondary }}
                                                    >
                                                        {feat}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                </Container>
            </section>
        );
    }

    // ------------------------------------------------------------
    // 4. EDITORIAL CARDS (default / interior / general) - image cards
    // ------------------------------------------------------------
    const gridCols = isMobile ? 'grid-cols-1 gap-6' : isTablet ? 'grid-cols-2 gap-6' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8';

    return (
        <section
            id="offerings"
            data-offerings-variant="editorial-cards"
            data-emphasis={compEmphasis}
            className={`relative ${isMobile ? 'px-4 py-14' : 'px-6 py-20 sm:px-12 sm:py-28'}`}
        >
            <Container maxWidth="wide">
                <div className="mx-auto max-w-7xl space-y-10">
                    <div className="space-y-2">
                        <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                            {displayTitle}
                        </h2>
                    </div>

                    <AsymmetricGrid gap="normal" className={gridCols}>
                        {offerings.map((item, idx) => {
                            const s = staggerItems[idx];
                            const isFeatured = idx === 0 && !isMobile && offerings.length >= 3;
                            return (
                                <div
                                    key={idx}
                                    data-span={isFeatured ? 'lg:col-span-8' : 'lg:col-span-6'}
                                    className={s.cls}
                                    style={s.style}
                                >
                                    <article className={`overflow-hidden flex flex-col border rounded-xl ${hoverLiftCls}`} style={{ borderColor: tokens.borderSubtle }}>
                                        {item.image && (
                                            <ImageCard
                                                src={item.image}
                                                alt={item.title}
                                                aspectRatio="4:3"
                                                crop="center"
                                                height={isFeatured ? 'h-72' : 'h-56'}
                                                hoverLift={false}
                                                rounded="none"
                                                border={false}
                                            />
                                        )}
                                        <div className="p-6 flex-1 flex flex-col gap-3">
                                            {item.badge && (
                                                <span className={`self-start px-2.5 py-0.5 text-[11px] rounded-full ${tokens.badgeClass}`}>
                                                    {item.badge}
                                                </span>
                                            )}
                                            <h3 style={{ fontFamily: tokens.fontHeading }} className="text-xl font-bold">
                                                {item.title}
                                            </h3>
                                            <p className="text-sm leading-relaxed flex-1" style={{ color: tokens.textSecondary }}>
                                                {item.desc}
                                            </p>
                                            {item.features && item.features.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5 pt-2">
                                                    {item.features.map((feat, fIdx) => (
                                                        <span
                                                            key={fIdx}
                                                            className="text-xs px-2 py-0.5 rounded"
                                                            style={{ backgroundColor: tokens.bgAlt, color: tokens.textSecondary }}
                                                        >
                                                            {feat}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                </div>
                            );
                        })}
                    </AsymmetricGrid>
                </div>
            </Container>
        </section>
    );
}
