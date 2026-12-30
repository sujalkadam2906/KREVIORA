import React from 'react';

interface BusinessLinksSectionProps {
    links: string[];
    errors: Record<string, string>;
    onChange: (index: number, value: string) => void;
    onAdd: () => void;
    onRemove: (index: number) => void;
}

const LINK_HINTS = [
    { label: 'Business website', placeholder: 'https://yourbusiness.com' },
    { label: 'Instagram / social', placeholder: 'https://instagram.com/yourbusiness' },
    { label: 'Google Maps / listing', placeholder: 'https://maps.google.com/...' },
];

export default function BusinessLinksSection({
    links,
    errors,
    onChange,
    onAdd,
    onRemove,
}: BusinessLinksSectionProps) {
    return (
        <section className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                    <h3 className="font-title text-[16px] font-semibold text-app-primary">
                        Online business links
                    </h3>
                    <p className="font-body text-[12.5px] text-app-secondary">
                        Public websites, social profiles, or map listings. We add <span className="font-mono text-[11px]">https://</span> automatically if omitted and read links safely during submission.
                    </p>
                </div>
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-app-muted shrink-0">
                    Optional
                </span>
            </div>

            <div className="space-y-3">
                {links.map((link, idx) => {
                    const hint = LINK_HINTS[idx] || {
                        label: `Additional link ${idx + 1}`,
                        placeholder: 'https://example.com/about',
                    };
                    const fieldError = errors[`links.${idx}`];

                    return (
                        <div key={idx} className="space-y-1">
                            <label
                                htmlFor={`business-link-${idx}`}
                                className="block font-label text-[12px] font-medium text-app-secondary"
                            >
                                {hint.label}
                            </label>
                            <div className="flex items-center gap-2">
                                <div className="flex-1 flex items-center gap-2 rounded-lg border border-app-border bg-app-surface px-3 min-h-[42px] focus-within:border-teal focus-within:ring-2 focus-within:ring-teal/20">
                                    <span className="material-symbols-outlined text-[18px] text-app-muted shrink-0" aria-hidden="true">
                                        link
                                    </span>
                                    <input
                                        id={`business-link-${idx}`}
                                        type="text"
                                        inputMode="url"
                                        autoCapitalize="none"
                                        autoCorrect="off"
                                        value={link}
                                        onChange={(e) => onChange(idx, e.target.value)}
                                        placeholder={hint.placeholder}
                                        className="w-full border-0 bg-transparent p-0 font-body text-[13.5px] text-app-primary placeholder:text-app-muted focus:outline-none focus:ring-0"
                                    />
                                </div>
                                {links.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => onRemove(idx)}
                                        aria-label={`Remove ${hint.label}`}
                                        className="w-10 h-10 rounded-lg border border-app-border bg-app-surface flex items-center justify-center text-app-secondary hover:text-error hover:border-error/30 hover:bg-error-container/40 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                                    >
                                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                                    </button>
                                )}
                            </div>
                            {fieldError && (
                                <p role="alert" className="font-body text-[12px] font-medium text-error">
                                    {fieldError}
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>

            {links.length < 6 && (
                <button
                    type="button"
                    onClick={onAdd}
                    className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-app-border px-3.5 py-2 font-label text-[12.5px] font-medium text-app-primary hover:border-teal/60 hover:bg-app-elevated transition-colors"
                >
                    <span className="material-symbols-outlined text-[16px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">
                        add
                    </span>
                    Add another link
                </button>
            )}
        </section>
    );
}
