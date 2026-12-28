import React from 'react';
import { formatFileSize, SavedEvidence } from './types';

interface SavedEvidenceListProps {
    files: SavedEvidence[];
    deletingId: number | null;
    onDelete: (evidence: SavedEvidence) => void;
}

const STATUS_META: Record<string, { label: string; classes: string; icon: string }> = {
    processed: {
        label: 'Saved',
        classes: 'bg-app-success-bg text-app-success border-app-success/20',
        icon: 'check_circle',
    },
    scanned_needs_ocr: {
        label: 'Needs OCR',
        classes: 'bg-app-warning-bg text-app-warning border-app-warning/25',
        icon: 'warning',
    },
    corrupted_image: {
        label: 'Unreadable',
        classes: 'bg-error-container text-on-error-container border-error/25',
        icon: 'error',
    },
    failed: {
        label: 'Failed',
        classes: 'bg-error-container text-on-error-container border-error/25',
        icon: 'error',
    },
    pending: {
        label: 'Pending',
        classes: 'bg-app-elevated text-app-secondary border-app-border',
        icon: 'schedule',
    },
};

export default function SavedEvidenceList({
    files,
    deletingId,
    onDelete,
}: SavedEvidenceListProps) {
    if (files.length === 0) return null;

    return (
        <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10.5px] font-medium uppercase tracking-wider text-app-secondary">
                    Saved in project ({files.length})
                </p>
                <span className="font-body text-[11.5px] text-app-muted">
                    Stored privately
                </span>
            </div>

            <ul className="space-y-2">
                {files.map((item) => {
                    const meta = STATUS_META[item.status || 'processed'] || STATUS_META.processed;
                    const isUrl = item.type === 'url';
                    const isImage = item.type === 'image';
                    const isDeleting = deletingId === item.id;

                    return (
                        <li
                            key={item.id}
                            className={`rounded-lg border border-app-border bg-app-elevated/60 px-3.5 py-2.5 flex items-center justify-between gap-3 transition-opacity ${
                                isDeleting ? 'opacity-50' : ''
                            }`}
                        >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                <span className="w-8 h-8 rounded-md bg-app-surface border border-app-border flex items-center justify-center text-teal-ink [[data-theme=midnight-pro]_&]:text-teal shrink-0">
                                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                                        {isUrl ? 'link' : isImage ? 'image' : 'description'}
                                    </span>
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="font-label text-[13px] font-medium text-app-primary truncate">
                                        {item.name}
                                    </p>
                                    <p className="font-mono text-[10.5px] text-app-muted truncate">
                                        {isUrl
                                            ? item.source_url || 'Website link'
                                            : `${item.type.toUpperCase()} · ${formatFileSize(item.size)}`}
                                        {item.note ? ` · ${item.note}` : ''}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-label text-[11px] font-medium whitespace-nowrap ${meta.classes}`}
                                >
                                    <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                                        {meta.icon}
                                    </span>
                                    {meta.label}
                                </span>

                                <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => onDelete(item)}
                                    aria-label={`Remove saved source ${item.name}`}
                                    className="w-7 h-7 rounded-md border border-transparent hover:border-error/30 hover:bg-error-container/50 flex items-center justify-center text-app-secondary hover:text-error transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                                >
                                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                        {isDeleting ? 'hourglass_top' : 'delete'}
                                    </span>
                                </button>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
