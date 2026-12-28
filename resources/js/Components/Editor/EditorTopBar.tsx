import React from 'react';
import { Link } from '@inertiajs/react';
import { ViewportDevice } from './types';

interface EditorTopBarProps {
    projectId: number;
    projectName: string;
    saveStatus: string;
    saveError: boolean;
    isSaving: boolean;
    isDirty: boolean;
    canUndo: boolean;
    canRedo: boolean;
    device: ViewportDevice;
    previewMode: boolean;
    onUndo: () => void;
    onRedo: () => void;
    onDeviceChange: (device: ViewportDevice) => void;
    onTogglePreview: () => void;
    onSave: () => void;
    onRegenerate: () => void;
}

export default function EditorTopBar({
    projectId,
    projectName,
    saveStatus,
    saveError,
    isSaving,
    isDirty,
    canUndo,
    canRedo,
    device,
    previewMode,
    onUndo,
    onRedo,
    onDeviceChange,
    onTogglePreview,
    onSave,
    onRegenerate,
}: EditorTopBarProps) {
    return (
        <header className="h-[64px] shrink-0 bg-app-surface border-b border-app-border px-3 sm:px-5 flex items-center justify-between gap-2 z-30">
            {/* Left: Brand, Back & Project Name + Save Status */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <Link
                    href={route('dashboard')}
                    aria-label="Back to dashboard"
                    className="w-8 h-8 rounded-md border border-app-border bg-app-surface flex items-center justify-center text-app-secondary hover:text-app-primary hover:bg-app-elevated shrink-0 transition-colors"
                >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
                </Link>

                <Link
                    href={route('dashboard')}
                    className="hidden sm:inline-flex items-center shrink-0 [[data-theme=midnight-pro]_&]:bg-[#FFFFFF] [[data-theme=midnight-pro]_&]:rounded-md [[data-theme=midnight-pro]_&]:px-1.5 [[data-theme=midnight-pro]_&]:py-0.5"
                    aria-label="KREVIORA Dashboard"
                >
                    <img
                        src="/images/kreviora-logo.png"
                        alt="KREVIORA"
                        className="h-[20px] w-auto object-contain"
                    />
                </Link>

                <span className="hidden sm:block h-4 w-px bg-app-border shrink-0" aria-hidden="true" />

                <h1 className="font-headline text-[14px] sm:text-[15.5px] font-semibold text-app-primary truncate max-w-[140px] sm:max-w-[220px]">
                    {projectName}
                </h1>

                <span
                    role="status"
                    className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] shrink-0 ${
                        saveError
                            ? 'bg-error-container border-error/30 text-on-error-container'
                            : isSaving
                              ? 'bg-teal-tint border-teal/30 text-teal-ink'
                              : isDirty
                                ? 'bg-app-warning-bg border-app-warning/30 text-app-warning'
                                : 'bg-app-elevated border-app-border text-app-secondary'
                    }`}
                >
                    <span
                        className={`w-1.5 h-1.5 rounded-full ${
                            saveError
                                ? 'bg-error'
                                : isSaving
                                  ? 'bg-teal motion-safe:animate-pulse'
                                  : isDirty
                                    ? 'bg-app-warning'
                                    : 'bg-app-success'
                        }`}
                        aria-hidden="true"
                    />
                    {saveStatus}
                </span>
            </div>

            {/* Center: Responsive Device Preview Switcher */}
            <div
                className="hidden lg:inline-flex items-center rounded-lg border border-app-border bg-app-elevated p-0.5 shrink-0"
                role="group"
                aria-label="Preview viewport"
            >
                {(
                    [
                        { id: 'Desktop', icon: 'desktop_windows', label: 'Desktop' },
                        { id: 'Tablet', icon: 'tablet_mac', label: 'Tablet' },
                        { id: 'Mobile', icon: 'smartphone', label: 'Mobile' },
                    ] as const
                ).map((item) => {
                    const active = device === item.id;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            aria-label={`${item.label} preview`}
                            aria-pressed={active}
                            onClick={() => onDeviceChange(item.id)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-label text-[12px] font-medium transition-colors ${
                                active
                                    ? 'bg-app-surface text-app-primary shadow-xs border border-app-border'
                                    : 'text-app-secondary hover:text-app-primary border border-transparent'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                {item.icon}
                            </span>
                            <span>{item.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* Right: Undo, Redo, Preview, Regenerate, Save, Publish */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <div className="inline-flex items-center rounded-md border border-app-border bg-app-surface">
                    <button
                        type="button"
                        onClick={onUndo}
                        disabled={!canUndo}
                        title="Undo (Ctrl+Z)"
                        aria-label="Undo"
                        className="p-1.5 text-app-secondary hover:text-app-primary disabled:opacity-35 transition-colors"
                    >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">undo</span>
                    </button>
                    <span className="h-4 w-px bg-app-border" aria-hidden="true" />
                    <button
                        type="button"
                        onClick={onRedo}
                        disabled={!canRedo}
                        title="Redo (Ctrl+Y)"
                        aria-label="Redo"
                        className="p-1.5 text-app-secondary hover:text-app-primary disabled:opacity-35 transition-colors"
                    >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">redo</span>
                    </button>
                </div>

                <button
                    type="button"
                    onClick={onTogglePreview}
                    aria-pressed={previewMode}
                    className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-md border font-label text-[12.5px] font-medium transition-colors ${
                        previewMode
                            ? 'bg-teal-tint border-teal text-teal-ink'
                            : 'bg-app-surface border-app-border text-app-primary hover:bg-app-elevated'
                    }`}
                >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        {previewMode ? 'edit' : 'visibility'}
                    </span>
                    <span>{previewMode ? 'Back to edit' : 'Preview'}</span>
                </button>

                <button
                    type="button"
                    onClick={onRegenerate}
                    title="Regenerate website blueprint"
                    className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-md border border-app-border bg-app-surface text-app-primary font-label text-[12.5px] font-medium hover:bg-app-elevated transition-colors"
                >
                    <span className="material-symbols-outlined text-[16px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">
                        autorenew
                    </span>
                    <span>Regenerate</span>
                </button>

                <button
                    type="button"
                    onClick={onSave}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-md border border-app-border bg-app-surface text-app-primary font-label text-[12.5px] font-semibold hover:bg-app-elevated disabled:opacity-50 transition-colors"
                >
                    <span>{saveError ? 'Retry save' : isSaving ? 'Saving…' : 'Save'}</span>
                </button>

                <Link
                    href={route('projects.publish', projectId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[34px] rounded-md bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[12.5px] font-semibold hover:bg-app-accent-hover transition-colors"
                >
                    <span>Publish</span>
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">rocket_launch</span>
                </Link>
            </div>
        </header>
    );
}
