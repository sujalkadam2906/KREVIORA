import React, { useRef, useState } from 'react';
import SavedEvidenceList from './SavedEvidenceList';
import { formatFileSize, SavedEvidence, UploadLimits } from './types';

interface SourceUploaderProps {
    queuedFiles: File[];
    savedFiles: SavedEvidence[];
    limits: UploadLimits;
    uploadProgress?: number | null;
    deletingEvidenceId: number | null;
    serverFileError?: string;
    onAddFiles: (files: File[]) => void;
    onRemoveQueued: (index: number) => void;
    onDeleteSaved: (evidence: SavedEvidence) => void;
}

const ALLOWED_EXT_REGEX = /\.(pdf|jpe?g|png|webp)$/i;

export default function SourceUploader({
    queuedFiles,
    savedFiles,
    limits,
    uploadProgress = null,
    deletingEvidenceId,
    serverFileError,
    onAddFiles,
    onRemoveQueued,
    onDeleteSaved,
}: SourceUploaderProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [inlineErrors, setInlineErrors] = useState<string[]>([]);

    const validateAndQueue = (incoming: File[]) => {
        const errors: string[] = [];
        const accepted: File[] = [];

        const existingKeys = new Set(
            queuedFiles.map((f) => `${f.name.toLowerCase()}::${f.size}`)
        );
        const savedKeys = new Set(
            savedFiles.map((f) => `${f.name.toLowerCase()}::${f.size ?? 0}`)
        );

        let runningCount = queuedFiles.length;

        for (const file of incoming) {
            if (!ALLOWED_EXT_REGEX.test(file.name)) {
                errors.push(`"${file.name}" is not supported. Allowed: PDF, JPG, JPEG, PNG, WEBP.`);
                continue;
            }
            if (file.size === 0) {
                errors.push(`"${file.name}" appears to be empty.`);
                continue;
            }
            if (file.size > limits.effectiveMaxBytes) {
                errors.push(
                    `"${file.name}" (${formatFileSize(file.size)}) exceeds the current ${limits.effectiveMaxLabel} per-file upload limit.`
                );
                continue;
            }

            const key = `${file.name.toLowerCase()}::${file.size}`;
            if (existingKeys.has(key)) {
                errors.push(`"${file.name}" is already queued for upload.`);
                continue;
            }
            if (savedKeys.has(key)) {
                errors.push(`"${file.name}" is already saved in this project.`);
                continue;
            }
            if (runningCount >= limits.maxFiles) {
                errors.push(`You can upload up to ${limits.maxFiles} files in a single submission.`);
                break;
            }

            existingKeys.add(key);
            accepted.push(file);
            runningCount += 1;
        }

        setInlineErrors(errors);
        if (accepted.length > 0) {
            onAddFiles(accepted);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const dropped = Array.from(e.dataTransfer.files);
        validateAndQueue(dropped);
    };

    const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        validateAndQueue(Array.from(e.target.files));
        e.target.value = '';
    };

    const totalQueuedBytes = queuedFiles.reduce((sum, f) => sum + f.size, 0);
    const overPostBudget = limits.postMaxBytes > 0 && totalQueuedBytes > limits.postMaxBytes;

    return (
        <section className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-0.5">
                    <h3 className="font-title text-[16px] font-semibold text-app-primary">
                        Upload documents, menus, or photos
                    </h3>
                    <p className="font-body text-[12.5px] text-app-secondary">
                        Files are validated and uploaded privately when you click Save draft or Extract &amp; review facts.
                    </p>
                </div>
                <span className="font-mono text-[10.5px] px-2.5 py-1 rounded-full bg-app-elevated border border-app-border text-app-secondary shrink-0 self-start">
                    Max {limits.effectiveMaxLabel} / file
                </span>
            </div>

            {limits.isRuntimeConstrained && (
                <div className="rounded-lg border border-app-warning/30 bg-app-warning-bg px-3.5 py-2.5 flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-[17px] text-app-warning shrink-0 mt-0.5" aria-hidden="true">
                        info
                    </span>
                    <p className="font-body text-[12px] leading-[17px] text-app-warning">
                        Your current PHP server limits uploads to <strong>{limits.effectiveMaxLabel} per file</strong> ({limits.postMaxLabel} total per submission, up to {limits.maxFiles} files). App validation supports up to {limits.appMaxLabel} per file when server limits are increased.
                    </p>
                </div>
            )}

            {/* Drag-and-Drop Zone */}
            <div
                onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        inputRef.current?.click();
                    }
                }}
                aria-label="Upload PDF, JPG, JPEG, PNG, or WEBP files"
                className={`rounded-xl border-2 border-dashed px-5 py-8 text-center cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50 ${
                    isDragging
                        ? 'border-teal bg-teal-tint/60'
                        : 'border-app-border bg-app-elevated/50 hover:border-teal/60 hover:bg-app-elevated'
                }`}
            >
                <input
                    ref={inputRef}
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={handleSelect}
                    className="sr-only"
                />
                <span className="mx-auto w-11 h-11 rounded-full bg-teal-tint border border-teal/30 flex items-center justify-center text-teal-ink mb-3">
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                        cloud_upload
                    </span>
                </span>
                <p className="font-label text-[13.5px] font-medium text-app-primary">
                    Drag &amp; drop files here, or{' '}
                    <span className="text-teal-ink [[data-theme=midnight-pro]_&]:text-teal underline underline-offset-2 font-semibold">
                        browse your computer
                    </span>
                </p>
                <p className="mt-1 font-body text-[12px] text-app-secondary">
                    Supported formats: <span className="font-mono text-[11px] font-medium">PDF, JPG, JPEG, PNG, WEBP</span>
                </p>
            </div>

            {/* Inline Validation Errors */}
            {(inlineErrors.length > 0 || serverFileError || overPostBudget) && (
                <div
                    role="alert"
                    className="rounded-lg border border-error/30 bg-error-container/70 px-3.5 py-2.5 space-y-1"
                >
                    {serverFileError && (
                        <p className="font-body text-[12px] font-medium text-on-error-container">
                            {serverFileError}
                        </p>
                    )}
                    {overPostBudget && (
                        <p className="font-body text-[12px] font-medium text-on-error-container">
                            Queued files total {formatFileSize(totalQueuedBytes)}, which exceeds the server&apos;s {limits.postMaxLabel} combined request limit. Remove a file or save in smaller batches.
                        </p>
                    )}
                    {inlineErrors.map((err, i) => (
                        <p key={`${err}-${i}`} className="font-body text-[12px] font-medium text-on-error-container">
                            {err}
                        </p>
                    ))}
                </div>
            )}

            {/* Real Upload Progress (Only during active multipart submission) */}
            {typeof uploadProgress === 'number' && uploadProgress > 0 && uploadProgress <= 100 && (
                <div className="rounded-lg border border-teal/30 bg-teal-tint/60 p-3 space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[11px] text-teal-ink">
                        <span>Uploading sources…</span>
                        <span className="tabular-nums">{uploadProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-app-surface overflow-hidden">
                        <div
                            className="h-full rounded-full bg-teal transition-[width] duration-150"
                            style={{ width: `${uploadProgress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Queued Local Files */}
            {queuedFiles.length > 0 && (
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-[10.5px] font-medium uppercase tracking-wider text-app-secondary">
                            Queued to upload ({queuedFiles.length})
                        </p>
                        <span className="font-mono text-[10.5px] text-app-muted tabular-nums">
                            {formatFileSize(totalQueuedBytes)} total
                        </span>
                    </div>

                    <ul className="space-y-2">
                        {queuedFiles.map((file, idx) => {
                            const isPdf = /\.pdf$/i.test(file.name);
                            return (
                                <li
                                    key={`${file.name}-${file.size}-${idx}`}
                                    className="rounded-lg border border-app-border bg-app-surface px-3.5 py-2.5 flex items-center justify-between gap-3"
                                >
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                        <span className="w-8 h-8 rounded-md bg-app-elevated border border-app-border flex items-center justify-center text-app-secondary shrink-0">
                                            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                                                {isPdf ? 'picture_as_pdf' : 'image'}
                                            </span>
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-label text-[13px] font-medium text-app-primary truncate">
                                                {file.name}
                                            </p>
                                            <p className="font-mono text-[10.5px] text-app-muted">
                                                {isPdf ? 'PDF' : 'IMAGE'} · {formatFileSize(file.size)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <span className="rounded-full bg-app-elevated border border-app-border px-2 py-0.5 font-label text-[11px] font-medium text-app-secondary">
                                            Queued
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => onRemoveQueued(idx)}
                                            aria-label={`Remove queued file ${file.name}`}
                                            className="w-7 h-7 rounded-md border border-transparent hover:border-app-border hover:bg-app-elevated flex items-center justify-center text-app-secondary hover:text-app-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                                        >
                                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
                                        </button>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}

            {/* Saved Evidence Files (From Save Draft or Edit Intake) */}
            <SavedEvidenceList
                files={savedFiles}
                deletingId={deletingEvidenceId}
                onDelete={onDeleteSaved}
            />
        </section>
    );
}
