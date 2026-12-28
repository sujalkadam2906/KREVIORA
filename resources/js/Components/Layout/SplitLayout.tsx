import React from 'react';

/**
 * SplitLayout
 * Two-column split with controllable column proportions.
 *
 * columnProportion examples:
 *   'lg:col-span-7' + visualProportion 'lg:col-span-5'  (70/30 editorial split)
 *   'lg:col-span-8' + visualProportion 'lg:col-span-4'  (66/33)
 *   'lg:col-span-6' + visualProportion 'lg:col-span-6'  (50/50)
 *
 * Mobile: single column, content first then visual.
 */
export interface SplitLayoutProps {
    children: React.ReactNode; // [0] = content, [1] = visual
    columnProportion?: string;
    visualProportion?: string;
    reverse?: boolean;
    align?: 'left' | 'center' | 'right';
    gap?: 'small' | 'normal' | 'large';
    className?: string;
}

const GAP_CLASSES: Record<string, string> = {
    small: 'gap-6 lg:gap-10',
    normal: 'gap-8 lg:gap-12',
    large: 'gap-12 lg:gap-16',
};

const ALIGN_CLASSES: Record<string, string> = {
    left: 'text-left lg:items-start',
    center: 'text-center lg:items-center',
    right: 'text-right lg:items-end',
};

export function SplitLayout({
    children,
    columnProportion = 'lg:col-span-7',
    visualProportion = 'lg:col-span-5',
    reverse = false,
    align = 'left',
    gap = 'normal',
    className,
}: SplitLayoutProps) {
    const kids = React.Children.toArray(children);
    const content = kids[0];
    const visual = kids[1];

    const contentSpan = reverse ? visualProportion : columnProportion;
    const visualSpan = reverse ? columnProportion : visualProportion;

    return (
        <div
            className={`relative w-full grid gap-6 ${GAP_CLASSES[gap]} ${ALIGN_CLASSES[align]} ${className ?? ''}`}
        >
            <div className={`col-span-1 ${contentSpan} min-w-0 space-y-4`}>
                {content}
            </div>
            {visual && (
                <div
                    className={`col-span-1 ${visualSpan} min-w-0 flex flex-col items-center justify-center`}
                >
                    {visual}
                </div>
            )}
        </div>
    );
}
