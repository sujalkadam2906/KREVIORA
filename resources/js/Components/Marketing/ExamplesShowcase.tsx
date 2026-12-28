import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BENCHMARK_PREVIEWS, PreviewShowcaseItem, useInView } from '@/Components/Marketing/motionHooks';

type FilterOption = 'All' | PreviewShowcaseItem['filterCategory'];
const FILTER_OPTIONS: FilterOption[] = ['All', 'Hospitality', 'Design', 'Industrial', 'SaaS'];

export default function ExamplesShowcase() {
    const sectionRef = useRef<HTMLElement>(null);
    const isVisible = useInView(sectionRef);
    const [activeFilter, setActiveFilter] = useState<FilterOption>('All');
    const [selectedItem, setSelectedItem] = useState<PreviewShowcaseItem | null>(null);

    const filteredItems = useMemo(() => {
        if (activeFilter === 'All') return BENCHMARK_PREVIEWS;
        return BENCHMARK_PREVIEWS.filter((item) => item.filterCategory === activeFilter);
    }, [activeFilter]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!selectedItem) return;
            if (e.key === 'Escape') {
                setSelectedItem(null);
            } else if (e.key === 'ArrowRight') {
                const idx = BENCHMARK_PREVIEWS.findIndex((i) => i.id === selectedItem.id);
                setSelectedItem(BENCHMARK_PREVIEWS[(idx + 1) % BENCHMARK_PREVIEWS.length]);
            } else if (e.key === 'ArrowLeft') {
                const idx = BENCHMARK_PREVIEWS.findIndex((i) => i.id === selectedItem.id);
                setSelectedItem(
                    BENCHMARK_PREVIEWS[(idx - 1 + BENCHMARK_PREVIEWS.length) % BENCHMARK_PREVIEWS.length],
                );
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [selectedItem]);

    const cycleSelected = (delta: number) => {
        if (!selectedItem) return;
        const idx = BENCHMARK_PREVIEWS.findIndex((i) => i.id === selectedItem.id);
        setSelectedItem(
            BENCHMARK_PREVIEWS[(idx + delta + BENCHMARK_PREVIEWS.length) % BENCHMARK_PREVIEWS.length],
        );
    };

    const countFor = (filter: FilterOption) =>
        filter === 'All'
            ? BENCHMARK_PREVIEWS.length
            : BENCHMARK_PREVIEWS.filter((i) => i.filterCategory === filter).length;

    return (
        <section
            ref={sectionRef}
            id="examples"
            className="scroll-mt-20 bg-light-surface border-b border-light-outline-variant"
        >
            <div
                className={`max-w-[1280px] mx-auto px-5 sm:px-md lg:px-3xl py-16 sm:py-2xl lg:py-4xl space-y-10 kreviora-reveal ${
                    isVisible ? 'is-visible' : ''
                }`}
            >
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                    <div className="space-y-2 max-w-2xl">
                        <span className="font-label text-label-md font-medium text-teal-ink">Generated examples</span>
                        <h2 className="font-display text-display-md-mobile lg:text-display-md font-bold text-deep-navy text-balance">
                            Five businesses. Five distinct design directions.
                        </h2>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant max-w-[42ch] text-pretty">
                        Each sample website uses its own theme, typography, and layout blueprint. Filter by industry or click any card to inspect full-size.
                    </p>
                </div>

                {/* Functional Industry Filter Tabs */}
                <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter example websites">
                    {FILTER_OPTIONS.map((filter) => {
                        const isActive = activeFilter === filter;
                        return (
                            <button
                                key={filter}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setActiveFilter(filter)}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border font-label text-[13px] font-medium transition-all duration-200 ${
                                    isActive
                                        ? 'bg-deep-navy text-white border-deep-navy shadow-[0_6px_18px_-8px_rgba(15,23,42,0.45)]'
                                        : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-deep-navy/35 hover:text-deep-navy'
                                }`}
                            >
                                <span>{filter}</span>
                                <span
                                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                                        isActive ? 'bg-white/15 text-mint' : 'bg-light-surface-dim text-light-on-surface-variant'
                                    }`}
                                >
                                    {countFor(filter)}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Balanced 2 + 3 desktop grid when viewing All, responsive grid when filtered */}
                <div
                    key={activeFilter}
                    className={
                        activeFilter === 'All'
                            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 items-stretch'
                            : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch'
                    }
                >
                    {filteredItems.map((item, idx) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedItem(item)}
                            style={{ animationDelay: `${idx * 65}ms` }}
                            className={`kreviora-fade-up kreviora-card-accent group text-left rounded-lg border border-light-outline-variant bg-light-surface overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_42px_-16px_rgba(15,23,42,0.18)] hover:border-deep-navy/25 ${
                                activeFilter === 'All'
                                    ? idx < 2
                                        ? 'lg:col-span-3'
                                        : idx === 4
                                          ? 'md:col-span-2 md:w-[calc(50%-12px)] md:mx-auto lg:col-span-2 lg:w-auto lg:mx-0'
                                          : 'lg:col-span-2'
                                    : ''
                            }`}
                        >
                            <div className="w-full aspect-[16/10] overflow-hidden border-b border-light-outline-variant bg-light-surface-dim">
                                <img
                                    src={item.image}
                                    alt={`${item.name} — ${item.industry} sample website`}
                                    loading="lazy"
                                    className="h-full w-[calc(100%+14px)] max-w-none object-cover object-left-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                                />
                            </div>
                            <div className="p-5 flex-1 flex flex-col gap-2.5 w-full">
                                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                                    <span className="font-label text-label-sm font-medium text-teal-ink">
                                        {item.industry}
                                    </span>
                                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-light-surface-container border border-light-outline-variant text-deep-navy shrink-0">
                                        {item.theme}
                                    </span>
                                </div>
                                <h3 className="font-title text-title-lg font-semibold text-deep-navy">
                                    {item.name}
                                </h3>
                                <p className="font-body text-body-sm text-light-on-surface-variant flex-1">
                                    {item.summary}
                                </p>
                                <div className="pt-3 mt-1 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 font-mono text-[11px] text-light-on-surface-variant">
                                    <span>{item.heroVariant} · {item.offeringsVariant}</span>
                                    <span className="inline-flex items-center gap-1 font-label text-[12px] font-medium text-deep-navy group-hover:text-teal-ink transition-colors shrink-0">
                                        Inspect
                                        <span className="material-symbols-outlined text-[15px] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">arrow_outward</span>
                                    </span>
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Full-Size Inspection Lightbox Modal with Prev/Next */}
            {selectedItem && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${selectedItem.name} website preview`}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/82 backdrop-blur-sm p-4 sm:p-6"
                    onClick={() => setSelectedItem(null)}
                >
                    <div
                        className="kreviora-modal-enter w-full max-w-5xl rounded-xl border border-light-outline-variant bg-light-surface overflow-hidden shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-light-outline-variant bg-light-surface-container-low">
                            <div className="min-w-0">
                                <h3 className="font-title text-title-md font-semibold text-deep-navy truncate">
                                    {selectedItem.name}
                                </h3>
                                <p className="font-mono text-[11px] text-light-on-surface-variant truncate">
                                    {selectedItem.theme} · {selectedItem.heroVariant} · {selectedItem.offeringsVariant} · {selectedItem.storyVariant}
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => cycleSelected(-1)}
                                    className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-light-outline-variant bg-white text-deep-navy hover:bg-light-surface-dim"
                                    aria-label="Previous example"
                                >
                                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => cycleSelected(1)}
                                    className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-light-outline-variant bg-white text-deep-navy hover:bg-light-surface-dim"
                                    aria-label="Next example"
                                >
                                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedItem(null)}
                                    className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-light-outline-variant bg-white text-deep-navy hover:bg-light-surface-dim ml-1"
                                    aria-label="Close preview"
                                >
                                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
                                </button>
                            </div>
                        </div>
                        <div className="max-h-[75vh] overflow-auto bg-light-surface-dim">
                            <img
                                key={selectedItem.id}
                                src={selectedItem.image}
                                alt={`${selectedItem.name} full desktop render`}
                                className="w-full h-auto block"
                            />
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
