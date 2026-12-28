import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import { PrimaryWebsiteThemeId, WEBSITE_THEMES } from '@/types/theme';

const THEME_LIST: PrimaryWebsiteThemeId[] = [
    'warm-classic',
    'elegant-premium',
    'modern-minimal',
    'editorial-botanical',
    'industrial-precision',
    'tech-clean',
    'bold-contemporary',
];

const THEME_GROUPS = [
    { key: 'all', label: 'All themes', count: 7 },
    { key: 'serif', label: 'Editorial', ids: ['warm-classic', 'elegant-premium', 'editorial-botanical'] },
    { key: 'clean', label: 'Modern & tech', ids: ['modern-minimal', 'tech-clean'] },
    { key: 'bold', label: 'Bold & industrial', ids: ['industrial-precision', 'bold-contemporary'] },
] as const;

type GroupKey = (typeof THEME_GROUPS)[number]['key'];

export default function ThemeTemplatesSection() {
    const [group, setGroup] = useState<GroupKey>('all');

    const visibleIds = THEME_LIST.filter((id) => {
        if (group === 'all') return true;
        const found = THEME_GROUPS.find((g) => g.key === group);
        return found && 'ids' in found ? (found.ids as readonly string[]).includes(id) : true;
    });

    return (
        <section id="templates" aria-labelledby="templates-heading" className="scroll-mt-24 flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                    <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal">
                        Design system library
                    </span>
                    <h2 id="templates-heading" className="font-headline text-[20px] sm:text-[22px] leading-[28px] tracking-[-0.015em] font-bold text-app-primary">
                        Website themes & direction
                    </h2>
                    <p className="font-body text-[13.5px] text-app-secondary">
                        KREVIORA generates sites using these 7 distinct visual directions. You can switch and fine-tune themes anytime in the editor.
                    </p>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 shrink-0" role="tablist" aria-label="Filter website themes">
                    {THEME_GROUPS.map((tab) => {
                        const active = group === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setGroup(tab.key)}
                                className={`shrink-0 px-3 py-1.5 rounded-full border font-label text-[12px] font-medium transition-colors ${
                                    active
                                        ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy border-app-accent'
                                        : 'bg-app-surface text-app-secondary border-app-border hover:text-app-primary hover:border-app-secondary/40'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {visibleIds.map((id) => {
                    const t = WEBSITE_THEMES[id];
                    return (
                        <article
                            key={t.id}
                            className="group flex flex-col rounded-xl border border-app-border bg-app-surface overflow-hidden transition-all duration-200 hover:border-teal/50 hover:shadow-[0_10px_28px_-14px_rgba(15,23,42,0.18)]"
                        >
                            {/* Mini Browser Theme Specimen */}
                            <div
                                className="relative aspect-[16/10] p-3.5 flex flex-col justify-between border-b border-app-border overflow-hidden"
                                style={{ backgroundColor: t.bgCanvas }}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1" aria-hidden="true">
                                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.borderAccent }} />
                                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.borderSubtle }} />
                                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.borderSubtle }} />
                                    </div>
                                    <span
                                        className="font-mono text-[9.5px] px-1.5 py-0.5 rounded uppercase tracking-wider"
                                        style={{
                                            backgroundColor: t.accentSoft,
                                            color: t.textPrimary,
                                            border: `1px solid ${t.borderAccent}`,
                                        }}
                                    >
                                        {t.fontCategory}
                                    </span>
                                </div>

                                <div className="flex items-end justify-between gap-3 transition-transform duration-300 group-hover:-translate-y-0.5">
                                    <div className="space-y-1 min-w-0">
                                        <div
                                            className="text-[28px] leading-none font-bold tracking-tight"
                                            style={{ fontFamily: t.fontHeading, color: t.textPrimary }}
                                        >
                                            Aa
                                        </div>
                                        <div className="h-1.5 w-14 rounded-full" style={{ backgroundColor: t.textMuted, opacity: 0.45 }} />
                                    </div>

                                    <div
                                        className="rounded-md px-2.5 py-1.5 border flex flex-col gap-1 shrink-0"
                                        style={{
                                            backgroundColor: t.bgSurface,
                                            borderColor: t.borderSubtle,
                                        }}
                                    >
                                        <span className="h-1.5 w-10 rounded-full" style={{ backgroundColor: t.textPrimary, opacity: 0.75 }} />
                                        <span className="h-2 w-8 rounded-sm" style={{ backgroundColor: t.accentPrimary }} />
                                    </div>
                                </div>
                            </div>

                            {/* Metadata & Action */}
                            <div className="p-4 flex flex-col gap-3 flex-1">
                                <div className="space-y-1 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="font-title text-[14.5px] font-semibold text-app-primary truncate">
                                            {t.name}
                                        </h3>
                                        <div className="flex items-center gap-1 shrink-0" aria-label="Theme color swatches">
                                            <span className="h-2.5 w-2.5 rounded-full border border-black/10" style={{ backgroundColor: t.bgCanvas }} />
                                            <span className="h-2.5 w-2.5 rounded-full border border-black/10" style={{ backgroundColor: t.accentPrimary }} />
                                            <span className="h-2.5 w-2.5 rounded-full border border-black/10" style={{ backgroundColor: t.textPrimary }} />
                                        </div>
                                    </div>
                                    <p className="font-body text-[12px] leading-[17px] text-app-secondary line-clamp-2">
                                        {t.tagline}
                                    </p>
                                </div>

                                <Link
                                    href={route('projects.create')}
                                    className="inline-flex items-center justify-between gap-2 rounded-md border border-app-border bg-app-elevated px-3 py-1.5 font-label text-[12px] font-medium text-app-primary transition-colors hover:border-teal/50 hover:bg-teal-tint hover:text-teal-ink [[data-theme=midnight-pro]_&]:hover:text-deep-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                                >
                                    <span>Start website</span>
                                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">arrow_forward</span>
                                </Link>
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
