import React from 'react';
import { OnboardingMode } from './types';

interface OnboardingStepperProps {
    mode: OnboardingMode;
    onModeChange: (mode: OnboardingMode) => void;
    isEditing?: boolean;
}

const WORKFLOW_STAGES = [
    { num: '1', label: 'Business sources', shortLabel: 'Sources', active: true },
    { num: '2', label: 'Fact review', shortLabel: 'Review', active: false },
    { num: '3', label: 'Edit & publish', shortLabel: 'Publish', active: false },
];

const MODES: {
    id: OnboardingMode;
    label: string;
    badge?: string;
    desc: string;
    icon: string;
}[] = [
    {
        id: 'hybrid',
        label: 'Hybrid',
        badge: 'Recommended',
        desc: 'Identity + sources + optional guided details',
        icon: 'tune',
    },
    {
        id: 'upload_first',
        label: 'Upload-first',
        desc: 'Fastest when you have PDFs, photos, or URLs',
        icon: 'upload_file',
    },
    {
        id: 'guided_first',
        label: 'Guided-first',
        desc: 'No documents required — enter details cleanly',
        icon: 'edit_note',
    },
];

export default function OnboardingStepper({
    mode,
    onModeChange,
    isEditing = false,
}: OnboardingStepperProps) {
    return (
        <div className="flex flex-col gap-5">
            {/* Three-stage workflow indicator */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-app-border pb-4">
                <div className="space-y-1">
                    <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal">
                        {isEditing ? 'Edit project intake' : 'New website project'}
                    </p>
                    <h2 className="font-headline text-[24px] sm:text-[26px] leading-[32px] tracking-[-0.02em] font-bold text-app-primary">
                        Tell us about your business
                    </h2>
                    <p className="font-body text-[13.5px] leading-[21px] text-app-secondary">
                        Share any mix of business details, files, or links. You will review every extracted fact before your site is generated.
                    </p>
                </div>

                <ol
                    aria-label="Website creation stages"
                    className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0"
                >
                    {WORKFLOW_STAGES.map((stage, idx) => (
                        <React.Fragment key={stage.num}>
                            {idx > 0 && (
                                <span className="h-px w-3 sm:w-6 bg-app-border shrink-0" aria-hidden="true" />
                            )}
                            <li
                                aria-current={stage.active ? 'step' : undefined}
                                className="inline-flex items-center gap-1.5 sm:gap-2 shrink-0"
                            >
                                <span
                                    className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-[11px] font-semibold border ${
                                        stage.active
                                            ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy border-app-accent'
                                            : 'bg-app-surface text-app-muted border-app-border'
                                    }`}
                                >
                                    {stage.num}
                                </span>
                                <span
                                    className={`font-label text-[12px] whitespace-nowrap ${
                                        stage.active ? 'font-semibold text-app-primary' : 'text-app-muted'
                                    }`}
                                >
                                    <span className="sm:hidden">{stage.shortLabel}</span>
                                    <span className="hidden sm:inline">{stage.label}</span>
                                </span>
                            </li>
                        </React.Fragment>
                    ))}
                </ol>
            </div>

            {/* Mode selector — preserves all entered data when switching */}
            <div
                role="radiogroup"
                aria-label="Onboarding mode"
                className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            >
                {MODES.map((item) => {
                    const selected = mode === item.id;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => onModeChange(item.id)}
                            className={`text-left rounded-xl border p-3.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50 ${
                                selected
                                    ? 'bg-app-surface border-teal ring-1 ring-teal/30 shadow-[0_6px_18px_-12px_rgba(15,23,42,0.16)]'
                                    : 'bg-app-surface border-app-border hover:border-app-secondary/40 hover:bg-app-elevated'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="inline-flex items-center gap-2">
                                    <span
                                        className={`material-symbols-outlined text-[18px] ${
                                            selected
                                                ? 'text-teal-ink [[data-theme=midnight-pro]_&]:text-teal'
                                                : 'text-app-secondary'
                                        }`}
                                        aria-hidden="true"
                                    >
                                        {item.icon}
                                    </span>
                                    <span className="font-label text-[13px] font-semibold text-app-primary">
                                        {item.label}
                                    </span>
                                </span>
                                {item.badge && (
                                    <span className="rounded-full bg-teal-tint border border-teal/30 px-2 py-0.5 font-mono text-[9.5px] font-medium text-teal-ink">
                                        {item.badge}
                                    </span>
                                )}
                            </div>
                            <p className="font-body text-[12px] leading-[17px] text-app-secondary">
                                {item.desc}
                            </p>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
