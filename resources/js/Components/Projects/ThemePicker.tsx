import React from 'react';
import { PrimaryWebsiteThemeId, WEBSITE_THEMES } from '@/types/theme';
import { CANONICAL_THEME_IDS } from './types';

interface ThemePickerProps {
    selectedTheme: PrimaryWebsiteThemeId;
    preferredColors: string;
    onSelectTheme: (themeId: PrimaryWebsiteThemeId) => void;
    onChangeColors: (value: string) => void;
}

export default function ThemePicker({
    selectedTheme,
    preferredColors,
    onSelectTheme,
    onChangeColors,
}: ThemePickerProps) {
    return (
        <div className="space-y-4">
            <div
                role="radiogroup"
                aria-label="Preferred website theme"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3"
            >
                {CANONICAL_THEME_IDS.map((id) => {
                    const t = WEBSITE_THEMES[id];
                    const active = selectedTheme === id;
                    return (
                        <button
                            key={id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => onSelectTheme(id)}
                            className={`text-left rounded-xl border p-3 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50 ${
                                active
                                    ? 'border-teal bg-app-surface ring-1 ring-teal/35 shadow-[0_6px_18px_-12px_rgba(15,23,42,0.18)]'
                                    : 'border-app-border bg-app-surface hover:border-app-secondary/40 hover:bg-app-elevated'
                            }`}
                        >
                            {/* Actual theme swatch preview */}
                            <div
                                aria-hidden="true"
                                className="h-12 rounded-md border border-black/10 px-3 flex items-center justify-between gap-2 mb-2.5"
                                style={{ backgroundColor: t.bgCanvas }}
                            >
                                <span
                                    className="text-[20px] font-bold leading-none"
                                    style={{ fontFamily: t.fontHeading, color: t.textPrimary }}
                                >
                                    Aa
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <span
                                        className="h-3.5 w-8 rounded-sm"
                                        style={{ backgroundColor: t.accentPrimary }}
                                    />
                                    <span
                                        className="h-3.5 w-3.5 rounded-full border border-black/10"
                                        style={{ backgroundColor: t.bgSurface }}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                                <span className="font-label text-[13px] font-semibold text-app-primary truncate">
                                    {t.name}
                                </span>
                                {active && (
                                    <span className="material-symbols-outlined text-[16px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal shrink-0" aria-hidden="true">
                                        check_circle
                                    </span>
                                )}
                            </div>
                            <p className="mt-0.5 font-body text-[11.5px] text-app-secondary line-clamp-1">
                                {t.tagline}
                            </p>
                        </button>
                    );
                })}
            </div>

            <div>
                <label htmlFor="preferred-colors" className="block font-label text-[12.5px] font-medium text-app-primary mb-1.5">
                    Color tone note <span className="font-mono text-[10px] text-app-muted ml-1">Optional</span>
                </label>
                <input
                    id="preferred-colors"
                    type="text"
                    value={preferredColors}
                    onChange={(e) => onChangeColors(e.target.value)}
                    placeholder="e.g. Warm ivory and terracotta, or crisp navy and white"
                    className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                />
            </div>
        </div>
    );
}
