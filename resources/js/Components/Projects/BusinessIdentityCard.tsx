import React from 'react';

interface BusinessIdentityCardProps {
    name: string;
    city: string;
    category: string;
    description: string;
    errors: Partial<Record<'name' | 'city' | 'category' | 'description', string>>;
    onChange: (field: 'name' | 'city' | 'category' | 'description', value: string) => void;
}

export default function BusinessIdentityCard({
    name,
    city,
    category,
    description,
    errors,
    onChange,
}: BusinessIdentityCardProps) {
    return (
        <section className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                    <h3 className="font-title text-[16px] font-semibold text-app-primary">
                        Business identity
                    </h3>
                    <p className="font-body text-[12.5px] text-app-secondary">
                        Business name and city are required so we can anchor your project and check for duplicate names.
                    </p>
                </div>
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-app-muted shrink-0">
                    Core info
                </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="project-name" className="flex items-center justify-between font-label text-[13px] font-medium text-app-primary mb-1.5">
                        <span>
                            Business name <span className="text-error" aria-hidden="true">*</span>
                        </span>
                        <span className="font-mono text-[10px] text-app-muted">Required</span>
                    </label>
                    <input
                        id="project-name"
                        name="name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => onChange('name', e.target.value)}
                        placeholder="e.g. Hearthstone Artisan Bakery"
                        className="w-full min-h-[42px] rounded-lg border border-app-border bg-app-surface px-3.5 font-body text-[14px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                    />
                    {errors.name && (
                        <p role="alert" className="mt-1.5 font-body text-[12px] font-medium text-error">
                            {errors.name}
                        </p>
                    )}
                </div>

                <div>
                    <label htmlFor="project-city" className="flex items-center justify-between font-label text-[13px] font-medium text-app-primary mb-1.5">
                        <span>
                            City <span className="text-error" aria-hidden="true">*</span>
                        </span>
                        <span className="font-mono text-[10px] text-app-muted">Required</span>
                    </label>
                    <input
                        id="project-city"
                        name="city"
                        type="text"
                        required
                        value={city}
                        onChange={(e) => onChange('city', e.target.value)}
                        placeholder="e.g. Pune, Austin, Melbourne"
                        className="w-full min-h-[42px] rounded-lg border border-app-border bg-app-surface px-3.5 font-body text-[14px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                    />
                    {errors.city && (
                        <p role="alert" className="mt-1.5 font-body text-[12px] font-medium text-error">
                            {errors.city}
                        </p>
                    )}
                </div>
            </div>

            <div>
                <label htmlFor="project-category" className="flex items-center justify-between font-label text-[13px] font-medium text-app-primary mb-1.5">
                    <span>Business category</span>
                    <span className="font-mono text-[10px] text-app-muted">Optional</span>
                </label>
                <input
                    id="project-category"
                    name="category"
                    type="text"
                    value={category}
                    onChange={(e) => onChange('category', e.target.value)}
                    placeholder="e.g. Neighborhood Bakery & Café, Interior Design Studio, CNC Manufacturing"
                    className="w-full min-h-[42px] rounded-lg border border-app-border bg-app-surface px-3.5 font-body text-[14px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                />
                {errors.category && (
                    <p role="alert" className="mt-1.5 font-body text-[12px] font-medium text-error">
                        {errors.category}
                    </p>
                )}
            </div>

            <div>
                <label htmlFor="project-description" className="flex items-center justify-between font-label text-[13px] font-medium text-app-primary mb-1.5">
                    <span>Short business description</span>
                    <span className="font-mono text-[10px] text-app-muted">Optional</span>
                </label>
                <textarea
                    id="project-description"
                    name="description"
                    rows={3}
                    value={description}
                    onChange={(e) => onChange('description', e.target.value)}
                    placeholder="Briefly describe what you offer, who you serve, and what sets your business apart."
                    className="w-full rounded-lg border border-app-border bg-app-surface px-3.5 py-2.5 font-body text-[14px] leading-[21px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20 resize-y"
                />
                <p className="mt-1 font-body text-[12px] text-app-muted">
                    Optional if your uploaded brochure or website URL already describes what you do.
                </p>
                {errors.description && (
                    <p role="alert" className="mt-1 font-body text-[12px] font-medium text-error">
                        {errors.description}
                    </p>
                )}
            </div>
        </section>
    );
}
