import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import IntelligenceLoader, {
    IntelligenceLoaderStatus,
    IntelligenceStageKey,
} from '@/Components/Intelligence/IntelligenceLoader';

interface Project {
    id: number;
    name: string;
    city: string;
    kind: string;
    status?: string;
}

interface GenerationProps {
    project: Project;
}

export default function Generation({ project }: GenerationProps) {
    const { billing, errors } = usePage().props as {
        billing?: {
            credits?: { available: number };
            operation_costs?: { website_generation?: number };
        } | null;
        errors?: Record<string, string>;
    };
    const generationCost = billing?.operation_costs?.website_generation ?? 10;
    const availableCredits = billing?.credits?.available;
    const hasEnoughCredits = typeof availableCredits !== 'number' || availableCredits >= generationCost;

    const [status, setStatus] = useState<IntelligenceLoaderStatus>('idle');
    const [activeStage, setActiveStage] = useState<IntelligenceStageKey>('design');
    const [completedStages, setCompletedStages] = useState<IntelligenceStageKey[]>([
        'receive',
        'understand',
        'discover',
        'structure',
    ]);
    const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);

    const startSynthesis = () => {
        setErrorMessage(undefined);
        setStatus('indeterminate');
        setActiveStage('design');
        setCompletedStages(['receive', 'understand', 'discover', 'structure']);

        router.post(
            route('projects.generate-site', project.id),
            {},
            {
                onError: (errs) => {
                    setStatus('error');
                    setActiveStage('build');
                    setErrorMessage(
                        errs?.generation ||
                            'The server could not complete website synthesis right now. Your verified facts and sources are safely preserved.'
                    );
                },
            }
        );
    };

    const goBackToReview = () => {
        router.visit(route('projects.review', project.id));
    };

    return (
        <AppLayout title={project.name} breadcrumb="Website synthesis">
            <Head title={`Synthesize website — ${project.name} — KREVIORA`} />

            <div className="mx-auto max-w-4xl space-y-5">
                <IntelligenceLoader
                    projectName={project.name}
                    activeStage={activeStage}
                    completedStages={completedStages}
                    status={status}
                    errorMessage={errorMessage}
                    onRetry={startSynthesis}
                    onBack={goBackToReview}
                    message={
                        status === 'indeterminate'
                            ? 'Generating structured blueprint and applying your verified facts. You will open the editor as soon as the server confirms.'
                            : 'Your business profile and verified facts are prepared. Start synthesis to generate your editable website blueprint.'
                    }
                />

                {errors?.generation && status === 'idle' && (
                    <div
                        role="alert"
                        className="rounded-xl border border-error/30 bg-error-container/75 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-on-error-container"
                    >
                        <p className="font-body text-[13px] font-medium">{errors.generation}</p>
                        <Link
                            href={route('billing.index')}
                            className="font-label text-[12.5px] font-semibold underline underline-offset-2"
                        >
                            View billing &amp; credits
                        </Link>
                    </div>
                )}

                {status === 'idle' && (
                    <div className="rounded-xl border border-app-border bg-app-surface px-5 py-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-body text-app-secondary border-b border-app-border pb-3">
                            <span>
                                This synthesis reserves <strong className="font-mono text-app-primary">{generationCost} credits</strong> on confirmation (refunded automatically if synthesis fails).
                            </span>
                            {typeof availableCredits === 'number' && (
                                <span className="font-mono text-[11.5px] text-app-primary">
                                    Available: <strong>{availableCredits}</strong>
                                </span>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={goBackToReview}
                                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-lg border border-app-border bg-app-surface font-label text-[13px] font-medium text-app-primary hover:bg-app-elevated"
                            >
                                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">arrow_back</span>
                                Back to fact review
                            </button>
                            <button
                                type="button"
                                disabled={!hasEnoughCredits}
                                onClick={startSynthesis}
                                className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-lg bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[13.5px] font-semibold hover:bg-app-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <span>
                                    {hasEnoughCredits
                                        ? `Generate & open editor (${generationCost} credits)`
                                        : 'Insufficient credits'}
                                </span>
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
