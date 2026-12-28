import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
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
                onError: () => {
                    setStatus('error');
                    setActiveStage('build');
                    setErrorMessage(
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

                {status === 'idle' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-app-border bg-app-surface px-5 py-4">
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
                            onClick={startSynthesis}
                            className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-lg bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[13.5px] font-semibold hover:bg-app-accent-hover transition-colors"
                        >
                            <span>Generate &amp; open editor</span>
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
                        </button>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
