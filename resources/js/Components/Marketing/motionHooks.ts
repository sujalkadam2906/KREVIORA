import { RefObject, useEffect, useState } from 'react';

export interface PreviewShowcaseItem {
    id: string;
    name: string;
    industry: string;
    filterCategory: 'Hospitality' | 'Design' | 'Industrial' | 'SaaS';
    city: string;
    theme: string;
    heroVariant: string;
    offeringsVariant: string;
    storyVariant: string;
    galleryVariant: string;
    ctaLabel: string;
    summary: string;
    image: string;
}

export const BENCHMARK_PREVIEWS: PreviewShowcaseItem[] = [
    {
        id: 'hearthstone',
        name: 'Hearthstone Artisan Bakery',
        industry: 'Artisan Bakery & Patisserie',
        filterCategory: 'Hospitality',
        city: 'Melbourne',
        theme: 'warm-classic',
        heroVariant: 'showcase-frame',
        offeringsVariant: 'menu-grid',
        storyVariant: 'founder-split',
        galleryVariant: 'bento-masonry',
        ctaLabel: 'Explore Specialties',
        summary: 'Warm terracotta and cream editorial layout built around stone-milled sourdough and laminated pastries.',
        image: '/images/previews/hearthstone-bakery.png',
    },
    {
        id: 'atelier-mercer',
        name: 'Atelier Mercer Interiors',
        industry: 'Luxury Interior Design Studio',
        filterCategory: 'Design',
        city: 'Sydney',
        theme: 'elegant-premium',
        heroVariant: 'full-bleed-overlay',
        offeringsVariant: 'editorial-cards',
        storyVariant: 'editorial-pullquote',
        galleryVariant: 'bento-masonry',
        ctaLabel: 'Book a Consultation',
        summary: 'Full-bleed architectural hero and portfolio-first storytelling with DM Serif Display typography.',
        image: '/images/previews/atelier-mercer.png',
    },
    {
        id: 'osteria-verde',
        name: 'Osteria Verde',
        industry: 'Fine Dining Restaurant',
        filterCategory: 'Hospitality',
        city: 'Austin',
        theme: 'bold-contemporary',
        heroVariant: 'full-bleed-overlay',
        offeringsVariant: 'menu-grid',
        storyVariant: 'editorial-pullquote',
        galleryVariant: 'filmstrip',
        ctaLabel: 'Reserve a Table',
        summary: 'Evening noir canvas paired with champagne accents, Cinzel headlines, and a structured menu grid.',
        image: '/images/previews/osteria-verde.png',
    },
    {
        id: 'apex-manufacturing',
        name: 'Apex Precision Manufacturing',
        industry: 'Industrial CNC Manufacturing',
        filterCategory: 'Industrial',
        city: 'Detroit',
        theme: 'industrial-precision',
        heroVariant: 'minimal-b2b',
        offeringsVariant: 'spec-table',
        storyVariant: 'timeline-stats',
        galleryVariant: 'clean-grid',
        ctaLabel: 'Request a Quote',
        summary: 'Typography-led B2B engineering layout with verified overview specs and sharp RFQ actions.',
        image: '/images/previews/apex-manufacturing.png',
    },
    {
        id: 'pulsegrid-cloud',
        name: 'PulseGrid Cloud',
        industry: 'B2B SaaS Software Startup',
        filterCategory: 'SaaS',
        city: 'San Francisco',
        theme: 'tech-clean',
        heroVariant: 'centered-typographic',
        offeringsVariant: 'capability-rows',
        storyVariant: 'timeline-stats',
        galleryVariant: 'clean-grid',
        ctaLabel: 'Get Started',
        summary: 'High-clarity SaaS composition with centered headline, crisp blue actions, and capability rows.',
        image: '/images/previews/pulsegrid-cloud.png',
    },
];

export function usePrefersReducedMotion(): boolean {
    const [reduced, setReduced] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return;
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        setReduced(mq.matches);
        const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);

    return reduced;
}

export function useInView(ref: RefObject<HTMLElement | null>, threshold = 0.14): boolean {
    const reduced = usePrefersReducedMotion();
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (reduced) {
            setIsVisible(true);
            return;
        }
        const el = ref.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setIsVisible(true);
            return;
        }
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.unobserve(el);
                }
            },
            { threshold, rootMargin: '0px 0px -36px 0px' },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [ref, threshold, reduced]);

    return isVisible;
}

/**
 * Tracks whether window scrollY exceeds threshold (emits only on boolean flip).
 */
export function useScrolled(threshold = 24): boolean {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const onScroll = () => {
            const next = window.scrollY > threshold;
            setScrolled((prev) => (prev === next ? prev : next));
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, [threshold]);

    return scrolled;
}

/**
 * Tracks which anchored section is currently active in the viewport.
 */
export function useActiveSection(sectionIds: string[]): string {
    const [activeId, setActiveId] = useState('');

    useEffect(() => {
        if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
        const elements = sectionIds
            .map((id) => document.getElementById(id))
            .filter((el): el is HTMLElement => el !== null);

        if (elements.length === 0) return;

        const visibility = new Map<string, number>();
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        visibility.set(entry.target.id, entry.intersectionRatio);
                    } else {
                        visibility.delete(entry.target.id);
                    }
                });

                let bestId = '';
                let bestRatio = 0;
                visibility.forEach((ratio, id) => {
                    if (ratio > bestRatio) {
                        bestRatio = ratio;
                        bestId = id;
                    }
                });
                if (bestId) {
                    setActiveId((prev) => (prev === bestId ? prev : bestId));
                }
            },
            {
                rootMargin: '-30% 0px -58% 0px',
                threshold: [0, 0.15, 0.35, 0.6],
            },
        );

        elements.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [sectionIds.join('|')]);

    return activeId;
}

/**
 * Zero-re-render damped pointer parallax writing --px / --py CSS length vars directly on ref.
 */
export function usePointerParallaxVars(
    ref: RefObject<HTMLElement | null>,
    maxOffset = 14,
): void {
    const reduced = usePrefersReducedMotion();

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        if (reduced || (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)) {
            el.style.setProperty('--px', '0px');
            el.style.setProperty('--py', '0px');
            return;
        }

        let targetX = 0;
        let targetY = 0;
        let currentX = 0;
        let currentY = 0;
        let rafId: number | null = null;

        const tick = () => {
            currentX += (targetX - currentX) * 0.12;
            currentY += (targetY - currentY) * 0.12;

            el.style.setProperty('--px', `${currentX.toFixed(2)}px`);
            el.style.setProperty('--py', `${currentY.toFixed(2)}px`);

            if (Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05) {
                rafId = window.requestAnimationFrame(tick);
            } else {
                rafId = null;
            }
        };

        const schedule = () => {
            if (rafId === null) {
                rafId = window.requestAnimationFrame(tick);
            }
        };

        const handleMove = (e: MouseEvent) => {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return;
            const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
            const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
            targetX = nx * maxOffset;
            targetY = ny * maxOffset;
            schedule();
        };

        const handleLeave = () => {
            targetX = 0;
            targetY = 0;
            schedule();
        };

        el.addEventListener('mousemove', handleMove, { passive: true });
        el.addEventListener('mouseleave', handleLeave);

        return () => {
            el.removeEventListener('mousemove', handleMove);
            el.removeEventListener('mouseleave', handleLeave);
            if (rafId !== null) window.cancelAnimationFrame(rafId);
        };
    }, [ref, maxOffset, reduced]);
}

/**
 * Zero-re-render hero scroll exit variable (--hero-scroll in 0..1) for opposing depth layers.
 */
export function useHeroScrollVars(ref: RefObject<HTMLElement | null>): void {
    const reduced = usePrefersReducedMotion();

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        if (reduced) {
            el.style.setProperty('--hero-scroll', '0');
            return;
        }

        let target = 0;
        let current = 0;
        let rafId: number | null = null;

        const readTarget = () => {
            const height = Math.max(el.offsetHeight, 1);
            target = Math.min(1, Math.max(0, window.scrollY / height));
            if (rafId === null) {
                rafId = window.requestAnimationFrame(tick);
            }
        };

        const tick = () => {
            current += (target - current) * 0.16;
            el.style.setProperty('--hero-scroll', current.toFixed(4));
            if (Math.abs(target - current) > 0.001) {
                rafId = window.requestAnimationFrame(tick);
            } else {
                current = target;
                el.style.setProperty('--hero-scroll', current.toFixed(4));
                rafId = null;
            }
        };

        readTarget();
        window.addEventListener('scroll', readTarget, { passive: true });
        window.addEventListener('resize', readTarget, { passive: true });

        return () => {
            window.removeEventListener('scroll', readTarget);
            window.removeEventListener('resize', readTarget);
            if (rafId !== null) window.cancelAnimationFrame(rafId);
        };
    }, [ref, reduced]);
}

/**
 * Scrubbed scroll-story hook writing continuous CSS variables directly onto stageRef
 * with damped lerp (bidirectional, reversible on upward scroll) and emitting activeIndex
 * ONLY when crossing a stage boundary.
 */
export function useScrubbedStory(
    wrapperRef: RefObject<HTMLElement | null>,
    stageRef: RefObject<HTMLElement | null>,
    stageCount = 5,
    stickyTopOffset = 68,
) {
    const reduced = usePrefersReducedMotion();
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        const wrapper = wrapperRef.current;
        const stage = stageRef.current;
        if (!wrapper || !stage) return;

        const applyVars = (p: number) => {
            stage.style.setProperty('--story-p', p.toFixed(4));
            const segment = 1 / stageCount;

            for (let i = 0; i < stageCount; i++) {
                const start = i * segment;
                const center = start + segment * 0.5;
                // Local stage completion: 0 at segment start, 1 at segment end
                const local = Math.min(1, Math.max(0, (p - start) / segment));
                // Signed distance from center normalized by half-width (-2..2)
                const dist = (p - center) / segment;
                // Crisp opacity envelope: 1.0 across core window (|dist|<=0.32), tight smooth fade (0.32->0.56) eliminating ghost bleed
                const absDist = Math.abs(dist);
                const opacity =
                    absDist <= 0.32
                        ? 1
                        : absDist >= 0.56
                          ? 0
                          : 1 - (absDist - 0.32) / 0.24;
                // Subtle vertical travel & scale reversal
                const shiftY = Math.max(-1, Math.min(1, -dist)) * 28; // exits upward (-), enters from below (+)
                const scale = 1 - Math.min(1, absDist) * 0.045;

                stage.style.setProperty(`--s${i}-local`, local.toFixed(4));
                stage.style.setProperty(`--s${i}-draw`, Math.max(0, 1 - local * 1.45).toFixed(4));
                stage.style.setProperty(`--s${i}-opacity`, opacity.toFixed(4));
                stage.style.setProperty(`--s${i}-y`, `${shiftY.toFixed(2)}px`);
                stage.style.setProperty(`--s${i}-scale`, scale.toFixed(4));
                stage.style.setProperty(`--s${i}-dist`, Math.max(-1.5, Math.min(1.5, dist)).toFixed(4));
            }
        };

        if (reduced) {
            applyVars(activeIndex / Math.max(1, stageCount - 1));
            return;
        }

        let target = 0;
        let current = 0;
        let rafId: number | null = null;
        let lastIdx = -1;

        const measure = () => {
            if (window.innerWidth < 1024) return;
            const rect = wrapper.getBoundingClientRect();
            const scrollable = wrapper.offsetHeight - (window.innerHeight - stickyTopOffset);
            if (scrollable <= 0) {
                target = 0;
            } else {
                const raw = (stickyTopOffset - rect.top) / scrollable;
                target = Math.min(1, Math.max(0, raw));
            }
            if (rafId === null) {
                rafId = window.requestAnimationFrame(tick);
            }
        };

        const tick = () => {
            current += (target - current) * 0.16;
            applyVars(current);

            const nextIdx = Math.min(stageCount - 1, Math.max(0, Math.floor(current * stageCount)));
            if (nextIdx !== lastIdx) {
                lastIdx = nextIdx;
                setActiveIndex(nextIdx);
            }

            if (Math.abs(target - current) > 0.0008) {
                rafId = window.requestAnimationFrame(tick);
            } else {
                current = target;
                applyVars(current);
                rafId = null;
            }
        };

        measure();
        current = target;
        applyVars(current);

        let resizeObserver: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(measure);
            resizeObserver.observe(wrapper);
        }

        window.addEventListener('scroll', measure, { passive: true });
        window.addEventListener('resize', measure, { passive: true });

        return () => {
            window.removeEventListener('scroll', measure);
            window.removeEventListener('resize', measure);
            if (resizeObserver) resizeObserver.disconnect();
            if (rafId !== null) window.cancelAnimationFrame(rafId);
        };
    }, [wrapperRef, stageRef, stageCount, stickyTopOffset, reduced]);

    const scrollToStage = (idx: number) => {
        const wrapper = wrapperRef.current;
        if (!wrapper) {
            setActiveIndex(idx);
            return;
        }
        if (reduced || typeof window === 'undefined' || window.innerWidth < 1024) {
            setActiveIndex(idx);
            return;
        }
        const scrollable = wrapper.offsetHeight - (window.innerHeight - stickyTopOffset);
        if (scrollable <= 0) {
            setActiveIndex(idx);
            return;
        }
        const centerProgress = (idx + 0.5) / stageCount;
        const targetTop = wrapper.offsetTop - stickyTopOffset + centerProgress * scrollable;
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
    };

    return { activeIndex, setActiveIndex, scrollToStage };
}
