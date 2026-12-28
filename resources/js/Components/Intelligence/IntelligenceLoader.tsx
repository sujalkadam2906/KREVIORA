import React from 'react';

export const INTELLIGENCE_STAGES = [
    { key: 'receive', label: 'Receive', desc: 'Collect submitted sources and owner inputs' },
    { key: 'understand', label: 'Understand', desc: 'Read business facts and check provenance' },
    { key: 'discover', label: 'Discover', desc: 'Flag missing fields and source conflicts' },
    { key: 'structure', label: 'Structure', desc: 'Organize verified profile and assets' },
    { key: 'design', label: 'Design', desc: 'Prepare creative blueprint and theme tokens' },
    { key: 'build', label: 'Build', desc: 'Render website with controlled components' },
] as const;

export type IntelligenceStageKey = (typeof INTELLIGENCE_STAGES)[number]['key'];
export type IntelligenceLoaderStatus = 'idle' | 'running' | 'indeterminate' | 'error' | 'complete';

interface IntelligenceLoaderProps {
    projectName?: string;
    activeStage: IntelligenceStageKey;
    completedStages: IntelligenceStageKey[];
    status: IntelligenceLoaderStatus;
    message?: string;
    errorMessage?: string;
    onRetry?: () => void;
    onBack?: () => void;
    backLabel?: string;
    compact?: boolean;
}

export default function IntelligenceLoader({
    projectName,
    activeStage,
    completedStages,
    status,
    message,
    errorMessage,
    onRetry,
    onBack,
    backLabel = 'Back to fact review',
    compact = false,
}: IntelligenceLoaderProps) {
    const activeIndex = Math.max(
        0,
        INTELLIGENCE_STAGES.findIndex((s) => s.key === activeStage)
    );
    const isBusy = status === 'running' || status === 'indeterminate';

    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy={isBusy}
            className={`rounded-xl border border-app-border bg-app-surface overflow-hidden shadow-[0_6px_24px_-12px_rgba(15,23,42,0.14)] ${
                compact ? 'p-5' : 'p-6 sm:p-8 lg:p-10'
            }`}
        >
            {/* Subtle top hairline matching KREVIORA navy -> teal -> mint identity */}
            <div
                aria-hidden="true"
                className="-mx-6 sm:-mx-8 lg:-mx-10 -mt-6 sm:-mt-8 lg:-mt-10 mb-6 h-[3px] bg-gradient-to-r from-deep-navy via-teal to-mint"
            />

            <div className={`grid gap-8 ${compact ? 'grid-cols-1' : 'lg:grid-cols-12 items-center'}`}>
                {/* Left: Stage sequence */}
                <div className={`${compact ? '' : 'lg:col-span-7'} space-y-5`}>
                    <div className="flex items-center gap-3">
                        <span className="inline-flex items-center [[data-theme=midnight-pro]_&]:bg-[#FFFFFF] [[data-theme=midnight-pro]_&]:rounded-md [[data-theme=midnight-pro]_&]:px-2 [[data-theme=midnight-pro]_&]:py-1">
                            <img
                                src="/images/kreviora-logo.png"
                                alt="KREVIORA"
                                className="h-[22px] w-auto object-contain"
                            />
                        </span>
                        <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] px-2.5 py-0.5 rounded-full bg-teal-tint border border-teal/30 text-teal-ink">
                            {status === 'error'
                                ? 'Action needed'
                                : status === 'complete'
                                  ? 'Complete'
                                  : isBusy
                                    ? 'Working'
                                    : 'Ready'}
                        </span>
                    </div>

                    <div className="space-y-1.5">
                        <h2 className="font-headline text-[22px] sm:text-[26px] leading-[32px] tracking-[-0.02em] font-bold text-app-primary">
                            {status === 'error'
                                ? 'Website synthesis could not finish.'
                                : status === 'complete'
                                  ? 'Your blueprint is ready.'
                                  : isBusy
                                    ? 'Preparing your grounded website…'
                                    : projectName
                                      ? `Ready to build ${projectName}`
                                      : 'Ready to build your website'}
                        </h2>
                        <p className="font-body text-[13.5px] leading-[21px] text-app-secondary">
                            {errorMessage ||
                                message ||
                                'Each stage maps directly to verified backend state. Nothing is marked complete until confirmed by the server.'}
                        </p>
                    </div>

                    {/* Indeterminate linear bar (no fake percentage!) */}
                    {isBusy && (
                        <div className="space-y-1.5" aria-hidden="true">
                            <div className="h-1.5 w-full rounded-full bg-app-elevated overflow-hidden">
                                <div className="h-full w-2/5 rounded-full bg-teal motion-safe:animate-pulse" />
                            </div>
                            <p className="font-mono text-[10.5px] text-app-muted">
                                Live server request in progress (indeterminate duration)
                            </p>
                        </div>
                    )}

                    {/* Six-stage progression */}
                    <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" aria-label="KREVIORA intelligence pipeline">
                        {INTELLIGENCE_STAGES.map((stage, idx) => {
                            const isDone = completedStages.includes(stage.key);
                            const isCurrent = !isDone && idx === activeIndex && status !== 'error';
                            const isFailedHere = status === 'error' && idx === activeIndex;

                            return (
                                <li
                                    key={stage.key}
                                    aria-current={isCurrent ? 'step' : undefined}
                                    className={`rounded-lg border px-3.5 py-2.5 flex items-start gap-2.5 transition-colors ${
                                        isDone
                                            ? 'border-app-success/25 bg-app-success-bg/50'
                                            : isCurrent
                                              ? 'border-teal/50 bg-teal-tint/60'
                                              : isFailedHere
                                                ? 'border-error/35 bg-error-container/60'
                                                : 'border-app-border bg-app-elevated/40'
                                    }`}
                                >
                                    <span
                                        className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 font-mono text-[10px] font-bold ${
                                            isDone
                                                ? 'bg-app-success text-white'
                                                : isCurrent
                                                  ? 'bg-teal text-deep-navy motion-safe:animate-pulse'
                                                  : isFailedHere
                                                    ? 'bg-error text-white'
                                                    : 'bg-app-surface border border-app-border text-app-muted'
                                        }`}
                                        aria-hidden="true"
                                    >
                                        {isDone ? '✓' : isFailedHere ? '!' : idx + 1}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="font-label text-[12.5px] font-semibold text-app-primary leading-tight">
                                            {stage.label}
                                        </p>
                                        <p className="font-body text-[11px] text-app-secondary mt-0.5 leading-snug">
                                            {stage.desc}
                                        </p>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>

                    {status === 'error' && (onRetry || onBack) && (
                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            {onRetry && (
                                <button
                                    type="button"
                                    onClick={onRetry}
                                    className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-lg bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[13.5px] font-semibold hover:bg-app-accent-hover transition-colors"
                                >
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
                                    Try again
                                </button>
                            )}
                            {onBack && (
                                <button
                                    type="button"
                                    onClick={onBack}
                                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-lg border border-app-border bg-app-surface text-app-primary font-label text-[13px] font-medium hover:bg-app-elevated transition-colors"
                                >
                                    {backLabel}
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Right: Restrained architectural progression visual (Documents -> Blueprint) */}
                {!compact && (
                    <div
                        aria-hidden="true"
                        className="lg:col-span-5 relative rounded-xl border border-app-border bg-app-elevated p-6 overflow-hidden min-h-[260px] flex items-center justify-center"
                    >
                        <div className="absolute inset-0 kreviora-grid-bg opacity-70" />
                        <div className="relative w-full max-w-[290px] flex flex-col gap-3">
                            <div className="flex items-center gap-2.5 rounded-lg border border-app-border bg-app-surface px-3 py-2.5 shadow-sm">
                                <span className="w-7 h-7 rounded bg-teal-tint border border-teal/30 flex items-center justify-center text-teal-ink">
                                    <span className="material-symbols-outlined text-[16px]">description</span>
                                </span>
                                <div className="min-w-0 flex-1 space-y-1">
                                    <span className="block h-1.5 w-24 rounded-full bg-app-primary/70" />
                                    <span className="block h-1.5 w-16 rounded-full bg-app-muted/50" />
                                </div>
                                <span className="font-mono text-[9.5px] text-teal-ink">Inputs</span>
                            </div>

                            <div className="mx-auto flex flex-col items-center gap-1">
                                <span className="h-4 w-px bg-teal/50" />
                                <span className={`h-2.5 w-2.5 rounded-full bg-teal ${isBusy ? 'motion-safe:animate-ping' : ''}`} />
                                <span className="h-4 w-px bg-teal/50" />
                            </div>

                            <div className="rounded-xl border border-app-border bg-app-surface shadow-md overflow-hidden">
                                <div className="px-3 py-2 border-b border-app-border bg-app-elevated flex items-center justify-between">
                                    <span className="font-mono text-[9.5px] text-app-secondary">blueprint.json</span>
                                    <span className="h-1.5 w-6 rounded-full bg-teal" />
                                </div>
                                <div className="p-3.5 space-y-2.5">
                                    <div className="h-2.5 w-3/4 rounded-sm bg-deep-navy [[data-theme=midnight-pro]_&]:bg-teal/80" />
                                    <div className="grid grid-cols-3 gap-1.5">
                                        <span className="h-9 rounded bg-teal-tint border border-teal/25" />
                                        <span className="h-9 rounded bg-app-elevated border border-app-border" />
                                        <span className="h-9 rounded bg-app-elevated border border-app-border" />
                                    </div>
                                    <div className="h-1.5 w-1/2 rounded-full bg-app-muted/50" />
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
