/**
 * KREVIORA Motion System
 * Lightweight, preference-respecting motion for generated websites.
 *
 * - IntersectionObserver-based scroll reveals
 * - Staggered child animations
 * - prefers-reduced-motion safe (all motion disabled when reduced motion is requested)
 * - No layout shifts: animations use opacity/transform only
 */

import { useEffect, useRef, useState, useCallback } from 'react';

/** Returns true when the user has requested reduced motion. */
export function prefersReducedMotion(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) {
        return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** CSS animation classes keyed by entrance type. */
export const ENTRANCE_CLASSES: Record<string, { base: string; active: string }> = {
    fade: {
        base: 'opacity-0',
        active: 'opacity-100 transition-opacity duration-700 ease-out',
    },
    'slide-up': {
        base: 'opacity-0 translate-y-6',
        active: 'opacity-100 translate-y-0 transition-all duration-700 ease-out',
    },
    'scale-up': {
        base: 'opacity-0 scale-95',
        active: 'opacity-100 scale-100 transition-all duration-700 ease-out',
    },
    none: {
        base: '',
        active: '',
    },
};

/**
 * useScrollReveal
 * Reveals an element when it enters the viewport. Respects prefers-reduced-motion
 * (element is immediately visible with no animation).
 */
export function useScrollReveal({
    entrance = 'fade',
    delayMs = 0,
    once = true,
    threshold = 0.12,
}: {
    entrance?: 'fade' | 'slide-up' | 'scale-up' | 'none';
    delayMs?: number;
    once?: boolean;
    threshold?: number;
} = {}) {
    const ref = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(prefersReducedMotion());
    const [mounted, setMounted] = useState(false);
    const hasTriggered = useRef(false);

    const handleObs = useCallback(
        (entries: IntersectionObserverEntry[]) => {
            if (prefersReducedMotion()) {
                setVisible(true);
                return;
            }
            for (const entry of entries) {
                if (entry.isIntersecting && (!once || !hasTriggered.current)) {
                    hasTriggered.current = true;
                    setVisible(true);
                }
            }
        },
        [once],
    );

    useEffect(() => {
        setMounted(true);
        if (!ref.current) return;
        const observer = new IntersectionObserver(handleObs, {
            threshold,
            rootMargin: '0px 0px -10% 0px',
        });
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [handleObs, threshold]);

    const cls = prefersReducedMotion()
        ? ''
        : `${ENTRANCE_CLASSES[entrance].base} ${visible ? ENTRANCE_CLASSES[entrance].active : ''}`;

    const style = {
        transitionDelay: prefersReducedMotion() || !visible || delayMs === 0 ? '0ms' : `${delayMs}ms`,
    };

    return { ref, cls, style, visible, mounted };
}

/**
 * useStaggerChildren
 * Returns staggered animation style for a list of children based on index.
 */
export function useStaggerChildren({
    count,
    entrance = 'fade',
    baseDelayMs = 80,
    maxDelayMs = 700,
}: {
    count: number;
    entrance?: 'fade' | 'slide-up' | 'scale-up' | 'none';
    baseDelayMs?: number;
    maxDelayMs?: number;
}) {
    const reduced = prefersReducedMotion();
    return Array.from({ length: count }, (_, i) => {
        const delay = reduced ? 0 : Math.min(baseDelayMs * i, maxDelayMs);
        const cls = reduced
            ? ''
            : `${ENTRANCE_CLASSES[entrance].base} ${ENTRANCE_CLASSES[entrance].active}`;
        return {
            key: `stagger-${i}`,
            index: i,
            cls,
            style: { transitionDelay: `${delay}ms` },
        };
    });
}

/**
 * useHoverLift
 * Returns a class string that lifts an element on hover, disabled under reduced motion.
 */
export function useHoverLift(enabled = true): string {
    if (!enabled || prefersReducedMotion()) {
        return '';
    }
    return 'group-hover:-translate-y-1 transition-transform duration-200 ease-out';
}
