import React from 'react';
import { GalleryVariant, ThemeTokens } from '@/types/theme';
import { Container } from '@/Components/Layout/Container';
import { ImageCard } from '@/Components/Layout/ImageCard';
import { AsymmetricGrid } from '@/Components/Layout/AsymmetricGrid';
import { useStaggerChildren, useHoverLift } from '@/lib/motion';

export interface GalleryItemData {
    id: number;
    file_name: string;
    title?: string;
    url: string;
    category?: string;
    caption?: string;
}

interface GallerySectionProps {
    variant: GalleryVariant;
    tokens: ThemeTokens;
    isMobile: boolean;
    isTablet?: boolean;
    items: GalleryItemData[];
    onOpenLightbox: (index: number) => void;
    /** Composition instructions from the blueprint. */
    composition?: {
        layout?: 'split' | 'stacked' | 'asymmetric' | 'full-bleed' | 'layered';
        alignment?: 'left' | 'center' | 'right';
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

export default function GallerySection({
    variant,
    tokens,
    isMobile,
    isTablet,
    items,
    onOpenLightbox,
    composition,
    motion,
}: GallerySectionProps) {
    if (!items || items.length === 0) return null;

    const compAnimation = composition?.animation ?? { entrance: 'slide-up', stagger: true, delay_ms: 120 };
    const compEmphasis = composition?.emphasis ?? 'medium';
    const compAlign = composition?.alignment ?? 'left';
    const motionHoverLift = motion?.hover_lift ?? true;
    const reduced =
        typeof window !== 'undefined' && window.matchMedia
            ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
            : false;
    const hoverLiftCls = useHoverLift(motionHoverLift && !reduced);
    const staggerItems = useStaggerChildren({
        count: items.length,
        entrance: (compAnimation.entrance as any) ?? 'slide-up',
        baseDelayMs: 60,
        maxDelayMs: 400,
    });

    const textCls =
        compAlign === 'center'
            ? 'text-center sm:text-center'
            : compAlign === 'right'
                ? 'text-right sm:text-right'
                : 'text-left sm:text-left';

    // ------------------------------------------------------------
    // 1. BENTO MASONRY (uneven editorial tiles)
    // ------------------------------------------------------------
    if (variant === 'bento-masonry') {
        return (
            <section
                id="gallery"
                data-gallery-variant="bento-masonry"
                data-emphasis={compEmphasis}
                className={`relative ${isMobile ? 'px-4 py-14' : 'px-6 py-20 sm:px-12 sm:py-28'}`}
            >
                <Container maxWidth="wide">
                    <div className="mx-auto max-w-7xl space-y-8">
                        <div className={`flex items-end justify-between gap-4 ${compAlign === 'center' ? 'justify-center' : ''}`}>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: tokens.accentPrimary }}>
                                    Visual Portfolio
                                </p>
                                <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                    Gallery
                                </h2>
                            </div>
                            <span className="text-xs" style={{ color: tokens.textMuted }}>
                                Click any image to enlarge
                            </span>
                        </div>

                        <div
                            className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-2 md:grid-cols-4'}`}
                            style={{ gridTemplateRows: 'masonry' }}
                        >
                            {items.map((img, idx) => {
                                const s = staggerItems[idx];
                                const isLead = !isMobile && idx === 0 && items.length >= 3;
                                return (
                                    <button
                                        key={img.id ?? idx}
                                        type="button"
                                        onClick={() => onOpenLightbox(idx)}
                                        className={`group relative overflow-hidden text-left border border-b ${tokens.radiusCard} ${isLead ? 'md:col-span-2 md:row-span-2' : ''} ${hoverLiftCls} ${s.cls}`}
                                        style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface, ...s.style }}
                                    >
                                        <ImageCard
                                            src={img.url}
                                            alt={img.title || img.file_name}
                                            aspectRatio="4:3"
                                            crop="center"
                                            height={isMobile ? 'h-56' : 'h-full'}
                                            hoverLift={false}
                                            rounded="none"
                                            border={false}
                                            loading="lazy"
                                        />
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </Container>
            </section>
        );
    }

    // ------------------------------------------------------------
    // 2. FILMSTRIP (horizontal showcase, atmospheric)
    // ------------------------------------------------------------
    if (variant === 'filmstrip') {
        return (
            <section
                id="gallery"
                data-gallery-variant="filmstrip"
                data-emphasis={compEmphasis}
                className={`relative ${isMobile ? 'px-4 py-14' : 'px-6 py-20 sm:px-12 sm:py-28'}`}
            >
                <Container maxWidth="wide">
                    <div className="mx-auto max-w-7xl space-y-6">
                        <div className={`flex items-end justify-between gap-4 ${compAlign === 'center' ? 'justify-center' : ''}`}>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: tokens.accentPrimary }}>
                                    Atmosphere &amp; Craft
                                </p>
                                <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                    Gallery
                                </h2>
                            </div>
                            <span className="text-xs" style={{ color: tokens.textMuted }}>
                                Scroll horizontally →
                            </span>
                        </div>

                        <div className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory -mx-4">
                            {items.map((img, idx) => {
                                const s = staggerItems[idx];
                                return (
                                    <button
                                        key={img.id ?? idx}
                                        type="button"
                                        onClick={() => onOpenLightbox(idx)}
                                        className={`group snap-start shrink-0 ${isMobile ? 'w-72' : 'w-80 sm:w-96'} overflow-hidden text-left border border-b ${tokens.radiusCard} ${hoverLiftCls} ${s.cls}`}
                                        style={{ borderColor: tokens.borderSubtle, backgroundColor: tokens.bgSurface, ...s.style }}
                                    >
                                        <ImageCard
                                            src={img.url}
                                            alt={img.title || img.file_name}
                                            aspectRatio="4:3"
                                            crop="center"
                                            height={isMobile ? 'h-52' : 'h-60'}
                                            hoverLift={false}
                                            rounded="none"
                                            border={false}
                                            loading="lazy"
                                        />
                                        {(img.title || img.caption) && (
                                            <div className="p-3.5 border-t" style={{ borderColor: tokens.borderSubtle }}>
                                                <p className="text-sm font-semibold truncate">{img.title || img.file_name}</p>
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </Container>
            </section>
        );
    }

    // ------------------------------------------------------------
    // 3. CLEAN GRID (default / structured)
    // ------------------------------------------------------------
    const gridCols = isMobile ? 'grid-cols-1 gap-5' : isTablet ? 'grid-cols-2 gap-6' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6';

    return (
        <section
            id="gallery"
            data-gallery-variant="clean-grid"
            data-emphasis={compEmphasis}
            className={`relative ${isMobile ? 'px-4 py-14' : 'px-6 py-20 sm:px-12 sm:py-28'}`}
        >
            <Container maxWidth="wide">
                <div className="mx-auto max-w-7xl space-y-8">
                    <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold ${textCls}`}>
                        Gallery
                    </h2>
                    <div className={`grid ${gridCols}`}>
                        {items.map((img, idx) => {
                            const s = staggerItems[idx];
                            return (
                                <button
                                    key={img.id ?? idx}
                                    type="button"
                                    onClick={() => onOpenLightbox(idx)}
                                    className={`group overflow-hidden text-left border border-b ${tokens.radiusCard} ${tokens.cardClass} ${hoverLiftCls} ${s.cls}`}
                                    style={{ ...s.style }}
                                >
                                    <ImageCard
                                        src={img.url}
                                        alt={img.title || img.file_name}
                                        aspectRatio="4:3"
                                        crop="center"
                                        height={isMobile ? 'h-52' : 'h-64'}
                                        hoverLift={false}
                                        rounded="none"
                                        border={false}
                                        loading="lazy"
                                    />
                                </button>
                            );
                        })}
                    </div>
                </div>
            </Container>
        </section>
    );
}
