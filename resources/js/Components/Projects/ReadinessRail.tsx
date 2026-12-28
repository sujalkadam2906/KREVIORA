import React from 'react';
import { WEBSITE_THEMES, PrimaryWebsiteThemeId } from '@/types/theme';
import { ProcessingWarning } from './types';

interface ReadinessRailProps {
    hasName: boolean;
    hasCity: boolean;
    queuedCount: number;
    savedCount: number;
    linksCount: number;
    hasGuidedDetails: boolean;
    selectedTheme: PrimaryWebsiteThemeId;
    processing: boolean;
    savingDraft: boolean;
    draftFeedback: {
        status: 'idle' | 'saving' | 'saved' | 'error';
        message?: string;
    };
    draftWarnings: ProcessingWarning[];
    onSaveDraft: () => void;
}

export default function ReadinessRail({
    hasName,
    hasCity,
    queuedCount,
    savedCount,
    linksCount,
    hasGuidedDetails,
    selectedTheme,
    processing,
    savingDraft,
    draftFeedback,
    draftWarnings,
    onSaveDraft,
}: ReadinessRailProps) {
    const canSubmit = hasName && hasCity && !processing && !savingDraft;
    const themeName = WEBSITE_THEMES[selectedTheme]?.name || 'Noble Reserve';
    const totalSources = queuedCount + savedCount;

    const rows = [
        {
            label: 'Business name',
            value: hasName ? 'Ready' : 'Required',
            done: hasName,
            required: true,
        },
        {
            label: 'City',
            value: hasCity ? 'Ready' : 'Required',
            done: hasCity,
            required: true,
        },
        {
            label: 'Source files',
            value:
                totalSources > 0
                    ? `${queuedCount} queued · ${savedCount} saved`
                    : 'Optional',
            done: totalSources > 0,
            required: false,
        },
        {
            label: 'Website links',
            value: linksCount > 0 ? `${linksCount} added` : 'Optional',
            done: linksCount > 0,
            required: false,
        },
        {
            label: 'Guided details',
            value: hasGuidedDetails ? 'Added' : 'Optional',
            done: hasGuidedDetails,
            required: false,
        },
    ];

    return (
        <aside className="lg:sticky lg:top-[96px] rounded-xl border border-app-border bg-app-surface p-5 space-y-5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)]">
            <div className="space-y-1">
                <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal">
                    Next step: Fact review
                </p>
                <h3 className="font-title text-[16px] font-semibold text-app-primary">
                    Ready to extract?
                </h3>
                <p className="font-body text-[12.5px] leading-[18px] text-app-secondary">
                    KREVIORA will inspect your sources and prepare facts for your review before generating your website.
                </p>
            </div>

            <dl className="divide-y divide-app-border border-y border-app-border">
                {rows.map((row) => (
                    <div key={row.label} className="py-2.5 flex items-center justify-between gap-2">
                        <dt className="font-label text-[12.5px] text-app-secondary">{row.label}</dt>
                        <dd
                            className={`font-mono text-[11px] font-medium tabular-nums ${
                                row.done
                                    ? 'text-teal-ink [[data-theme=midnight-pro]_&]:text-teal'
                                    : row.required
                                      ? 'text-app-warning'
                                      : 'text-app-muted'
                            }`}
                        >
                            {row.value}
                        </dd>
                    </div>
                ))}
                <div className="py-2.5 flex items-center justify-between gap-2">
                    <dt className="font-label text-[12.5px] text-app-secondary">Theme</dt>
                    <dd className="font-label text-[12px] font-medium text-app-primary truncate">
                        {themeName}
                    </dd>
                </div>
            </dl>

            <div className="space-y-2.5">
                <button
                    type="submit"
                    disabled={!canSubmit}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[13.5px] font-semibold hover:bg-app-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                >
                    <span>{processing ? 'Processing sources…' : 'Extract & review facts'}</span>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        arrow_forward
                    </span>
                </button>

                <button
                    type="button"
                    disabled={savingDraft || processing}
                    onClick={onSaveDraft}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-lg border border-app-border bg-app-surface text-app-primary font-label text-[13px] font-medium hover:bg-app-elevated transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                >
                    <span className="material-symbols-outlined text-[17px] text-app-secondary" aria-hidden="true">
                        {savingDraft ? 'hourglass_top' : 'save'}
                    </span>
                    <span>{savingDraft ? 'Saving draft…' : 'Save draft'}</span>
                </button>

                {draftFeedback.status === 'saved' && draftFeedback.message && (
                    <p
                        role="status"
                        className="rounded-lg border border-app-success/25 bg-app-success-bg px-3 py-2 font-body text-[12px] font-medium text-app-success flex items-center gap-1.5"
                    >
                        <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">check_circle</span>
                        <span>{draftFeedback.message}</span>
                    </p>
                )}

                {draftFeedback.status === 'error' && draftFeedback.message && (
                    <p
                        role="alert"
                        className="rounded-lg border border-error/30 bg-error-container/70 px-3 py-2 font-body text-[12px] font-medium text-on-error-container"
                    >
                        {draftFeedback.message}
                    </p>
                )}

                {draftWarnings.length > 0 && (
                    <div
                        role="status"
                        className="rounded-lg border border-app-warning/30 bg-app-warning-bg px-3 py-2 space-y-1"
                    >
                        {draftWarnings.map((w, i) => (
                            <p key={i} className="font-body text-[11.5px] leading-[16px] text-app-warning">
                                {w.message}
                            </p>
                        ))}
                    </div>
                )}
            </div>

            <div className="rounded-lg bg-app-elevated border border-app-border px-3.5 py-3 flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[17px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal shrink-0 mt-0.5" aria-hidden="true">
                    verified_user
                </span>
                <p className="font-body text-[11.5px] leading-[17px] text-app-secondary">
                    Nothing is published automatically. Every extracted fact is shown with its source for your confirmation before build.
                </p>
            </div>
        </aside>
    );
}
