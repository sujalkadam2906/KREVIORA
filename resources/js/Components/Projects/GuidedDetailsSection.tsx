import React, { useState } from 'react';
import { PrimaryWebsiteThemeId } from '@/types/theme';
import ThemePicker from './ThemePicker';
import { OnboardingMode, ProductItem } from './types';

interface GuidedFormFields {
    founded_year: string;
    address: string;
    state: string;
    pincode: string;
    service_areas: string;
    phone: string;
    whatsapp: string;
    email: string;
    products_services: ProductItem[];
    hours: string;
    delivery_available: boolean;
    booking_available: boolean;
    payment_methods: string[];
    facilities: string[];
    preferred_colors: string;
    preferred_theme: PrimaryWebsiteThemeId;
    objectives: string[];
}

interface GuidedDetailsSectionProps {
    mode: OnboardingMode;
    values: GuidedFormFields;
    onFieldChange: <K extends keyof GuidedFormFields>(field: K, value: GuidedFormFields[K]) => void;
}

const PAYMENT_OPTIONS = ['Cash', 'UPI / QR', 'Credit / Debit Cards', 'Net Banking', 'Cash on Delivery'];
const FACILITY_OPTIONS = [
    'Pure Veg / Eggless Options',
    'Parking Available',
    'Air Conditioned',
    'Wheelchair Accessible',
    'Takeaway Counter',
    'Wi-Fi',
];
const OBJECTIVE_OPTIONS = [
    'Showcase products & services',
    'Generate inquiries',
    'Drive store / office visits',
    'Accept bookings or custom orders',
    'Build brand trust & story',
];

function AccordionPanel({
    title,
    subtitle,
    icon,
    badge,
    open,
    onToggle,
    children,
}: {
    title: string;
    subtitle: string;
    icon: string;
    badge?: string;
    open: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}) {
    return (
        <div className="rounded-xl border border-app-border bg-app-surface overflow-hidden">
            <button
                type="button"
                aria-expanded={open}
                onClick={onToggle}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-app-elevated/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal/50"
            >
                <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-app-elevated border border-app-border flex items-center justify-center text-teal-ink [[data-theme=midnight-pro]_&]:text-teal shrink-0">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{icon}</span>
                    </span>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="font-title text-[14.5px] font-semibold text-app-primary truncate">
                                {title}
                            </span>
                            {badge && (
                                <span className="rounded-full bg-teal-tint border border-teal/30 px-2 py-0.5 font-mono text-[10px] text-teal-ink">
                                    {badge}
                                </span>
                            )}
                        </div>
                        <p className="font-body text-[12px] text-app-secondary truncate">{subtitle}</p>
                    </div>
                </div>
                <span
                    className={`material-symbols-outlined text-[20px] text-app-muted transition-transform duration-150 shrink-0 ${
                        open ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                >
                    expand_more
                </span>
            </button>

            {open && (
                <div className="px-5 pb-5 pt-2 border-t border-app-border space-y-4">
                    {children}
                </div>
            )}
        </div>
    );
}

export default function GuidedDetailsSection({
    mode,
    values,
    onFieldChange,
}: GuidedDetailsSectionProps) {
    const defaultOpen = mode === 'guided_first';
    const [openMap, setOpenMap] = useState<Record<string, boolean>>({
        contact: defaultOpen || mode === 'hybrid',
        offerings: defaultOpen,
        operations: defaultOpen,
        theme: true,
        objectives: defaultOpen,
    });

    const toggle = (key: string) => {
        setOpenMap((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const toggleArrayItem = (field: 'payment_methods' | 'facilities' | 'objectives', item: string) => {
        const list = values[field];
        onFieldChange(
            field,
            list.includes(item) ? list.filter((i) => i !== item) : [...list, item]
        );
    };

    const addProduct = () => {
        onFieldChange('products_services', [
            ...values.products_services,
            { name: '', desc: '', price: '', category: '', is_specialty: false },
        ]);
    };

    const updateProduct = (index: number, field: keyof ProductItem, value: string | boolean) => {
        const next = [...values.products_services];
        next[index] = { ...next[index], [field]: value };
        onFieldChange('products_services', next);
    };

    const removeProduct = (index: number) => {
        if (values.products_services.length <= 1) {
            onFieldChange('products_services', [
                { name: '', desc: '', price: '', category: '', is_specialty: false },
            ]);
        } else {
            onFieldChange(
                'products_services',
                values.products_services.filter((_, i) => i !== index)
            );
        }
    };

    const filledProductsCount = values.products_services.filter((p) => p.name.trim()).length;
    const hasContact = Boolean(values.phone.trim() || values.email.trim() || values.address.trim());

    return (
        <section className="space-y-3" aria-label="Optional guided business details">
            <div className="flex items-center justify-between gap-2 px-0.5">
                <div>
                    <h3 className="font-title text-[15px] font-semibold text-app-primary">
                        {mode === 'guided_first' ? 'Guided business details' : 'Optional business details'}
                    </h3>
                    <p className="font-body text-[12px] text-app-secondary">
                        {mode === 'guided_first'
                            ? 'Fill in only what applies — no documents required.'
                            : 'Expand any section to fill gaps before fact review.'}
                    </p>
                </div>
            </div>

            {/* 1. Contact & Location */}
            <AccordionPanel
                title="Contact & location"
                subtitle="Address, phone, WhatsApp, email, and founding year"
                icon="location_on"
                badge={hasContact ? 'Added' : undefined}
                open={openMap.contact}
                onToggle={() => toggle('contact')}
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div>
                        <label htmlFor="detail-phone" className="block font-label text-[12.5px] font-medium text-app-primary mb-1">
                            Phone number
                        </label>
                        <input
                            id="detail-phone"
                            type="tel"
                            value={values.phone}
                            onChange={(e) => onFieldChange('phone', e.target.value)}
                            placeholder="e.g. +91 98220 12345"
                            className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13.5px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                        />
                    </div>
                    <div>
                        <label htmlFor="detail-whatsapp" className="block font-label text-[12.5px] font-medium text-app-primary mb-1">
                            WhatsApp number
                        </label>
                        <input
                            id="detail-whatsapp"
                            type="tel"
                            value={values.whatsapp}
                            onChange={(e) => onFieldChange('whatsapp', e.target.value)}
                            placeholder="Optional WhatsApp contact"
                            className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13.5px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                        />
                    </div>
                    <div>
                        <label htmlFor="detail-email" className="block font-label text-[12.5px] font-medium text-app-primary mb-1">
                            Email address
                        </label>
                        <input
                            id="detail-email"
                            type="email"
                            value={values.email}
                            onChange={(e) => onFieldChange('email', e.target.value)}
                            placeholder="e.g. hello@yourbusiness.com"
                            className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13.5px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                        />
                    </div>
                    <div>
                        <label htmlFor="detail-founded" className="block font-label text-[12.5px] font-medium text-app-primary mb-1">
                            Founded year
                        </label>
                        <input
                            id="detail-founded"
                            type="text"
                            value={values.founded_year}
                            onChange={(e) => onFieldChange('founded_year', e.target.value)}
                            placeholder="e.g. 2016"
                            className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13.5px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <label htmlFor="detail-address" className="block font-label text-[12.5px] font-medium text-app-primary mb-1">
                            Street address
                        </label>
                        <input
                            id="detail-address"
                            type="text"
                            value={values.address}
                            onChange={(e) => onFieldChange('address', e.target.value)}
                            placeholder="e.g. 124 Maple Street, Suite 4"
                            className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13.5px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                        />
                    </div>
                    <div>
                        <label htmlFor="detail-state" className="block font-label text-[12.5px] font-medium text-app-primary mb-1">
                            State / region
                        </label>
                        <input
                            id="detail-state"
                            type="text"
                            value={values.state}
                            onChange={(e) => onFieldChange('state', e.target.value)}
                            placeholder="e.g. Maharashtra"
                            className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13.5px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                        />
                    </div>
                    <div>
                        <label htmlFor="detail-pincode" className="block font-label text-[12.5px] font-medium text-app-primary mb-1">
                            Postal / ZIP code
                        </label>
                        <input
                            id="detail-pincode"
                            type="text"
                            value={values.pincode}
                            onChange={(e) => onFieldChange('pincode', e.target.value)}
                            placeholder="e.g. 416001"
                            className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13.5px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <label htmlFor="detail-service-areas" className="block font-label text-[12.5px] font-medium text-app-primary mb-1">
                            Service areas
                        </label>
                        <input
                            id="detail-service-areas"
                            type="text"
                            value={values.service_areas}
                            onChange={(e) => onFieldChange('service_areas', e.target.value)}
                            placeholder="e.g. Downtown, South District, Surrounding suburbs"
                            className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13.5px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                        />
                    </div>
                </div>
            </AccordionPanel>

            {/* 2. Products & Services */}
            <AccordionPanel
                title="Products & services"
                subtitle="Highlight offerings, pricing, and signature specialties"
                icon="inventory_2"
                badge={filledProductsCount > 0 ? `${filledProductsCount} added` : undefined}
                open={openMap.offerings}
                onToggle={() => toggle('offerings')}
            >
                <div className="space-y-3 pt-2">
                    {values.products_services.map((item, idx) => (
                        <div
                            key={idx}
                            className="rounded-lg border border-app-border bg-app-elevated/50 p-3.5 space-y-3"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[10.5px] font-medium text-app-muted uppercase tracking-wider">
                                    Item {idx + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => removeProduct(idx)}
                                    className="font-label text-[11.5px] text-app-secondary hover:text-error"
                                >
                                    Remove
                                </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <input
                                    type="text"
                                    value={item.name}
                                    onChange={(e) => updateProduct(idx, 'name', e.target.value)}
                                    placeholder="Item or service name"
                                    aria-label={`Offering ${idx + 1} name`}
                                    className="sm:col-span-2 min-h-[38px] rounded-md border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                                />
                                <input
                                    type="text"
                                    value={item.price}
                                    onChange={(e) => updateProduct(idx, 'price', e.target.value)}
                                    placeholder="Price (optional)"
                                    aria-label={`Offering ${idx + 1} price`}
                                    className="min-h-[38px] rounded-md border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                                />
                                <input
                                    type="text"
                                    value={item.desc}
                                    onChange={(e) => updateProduct(idx, 'desc', e.target.value)}
                                    placeholder="Short description"
                                    aria-label={`Offering ${idx + 1} description`}
                                    className="sm:col-span-2 min-h-[38px] rounded-md border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                                />
                                <input
                                    type="text"
                                    value={item.category}
                                    onChange={(e) => updateProduct(idx, 'category', e.target.value)}
                                    placeholder="Category"
                                    aria-label={`Offering ${idx + 1} category`}
                                    className="min-h-[38px] rounded-md border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                                />
                            </div>
                            <label className="inline-flex items-center gap-2 font-label text-[12px] text-app-secondary cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={item.is_specialty}
                                    onChange={(e) => updateProduct(idx, 'is_specialty', e.target.checked)}
                                    className="h-4 w-4 rounded border-app-border text-teal focus:ring-teal/30"
                                />
                                Mark as featured specialty
                            </label>
                        </div>
                    ))}

                    <button
                        type="button"
                        onClick={addProduct}
                        className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-app-border px-3.5 py-2 font-label text-[12.5px] font-medium text-app-primary hover:border-teal/60 hover:bg-app-elevated transition-colors"
                    >
                        <span className="material-symbols-outlined text-[16px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">add</span>
                        Add product or service
                    </button>
                </div>
            </AccordionPanel>

            {/* 3. Operations & Policies */}
            <AccordionPanel
                title="Operating hours & facilities"
                subtitle="Hours, delivery/booking, payment methods, and amenities"
                icon="schedule"
                badge={values.hours.trim() ? 'Added' : undefined}
                open={openMap.operations}
                onToggle={() => toggle('operations')}
            >
                <div className="space-y-4 pt-2">
                    <div>
                        <label htmlFor="detail-hours" className="block font-label text-[12.5px] font-medium text-app-primary mb-1">
                            Operating hours
                        </label>
                        <input
                            id="detail-hours"
                            type="text"
                            value={values.hours}
                            onChange={(e) => onFieldChange('hours', e.target.value)}
                            placeholder="e.g. Mon–Sat: 8:00 AM – 8:00 PM (Closed Sundays)"
                            className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13.5px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex items-start gap-2.5 rounded-lg border border-app-border bg-app-elevated/50 p-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={values.delivery_available}
                                onChange={(e) => onFieldChange('delivery_available', e.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded border-app-border text-teal focus:ring-teal/30"
                            />
                            <span>
                                <span className="block font-label text-[12.5px] font-semibold text-app-primary">Delivery available</span>
                                <span className="block font-body text-[11.5px] text-app-secondary">Local dispatch or home delivery</span>
                            </span>
                        </label>
                        <label className="flex items-start gap-2.5 rounded-lg border border-app-border bg-app-elevated/50 p-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={values.booking_available}
                                onChange={(e) => onFieldChange('booking_available', e.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded border-app-border text-teal focus:ring-teal/30"
                            />
                            <span>
                                <span className="block font-label text-[12.5px] font-semibold text-app-primary">Bookings / appointments</span>
                                <span className="block font-body text-[11.5px] text-app-secondary">Advance orders or reservations</span>
                            </span>
                        </label>
                    </div>

                    <div>
                        <p className="font-mono text-[10.5px] font-medium uppercase tracking-wider text-app-muted mb-2">
                            Payment methods
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {PAYMENT_OPTIONS.map((m) => {
                                const selected = values.payment_methods.includes(m);
                                return (
                                    <button
                                        key={m}
                                        type="button"
                                        aria-pressed={selected}
                                        onClick={() => toggleArrayItem('payment_methods', m)}
                                        className={`px-3 py-1.5 rounded-full border font-label text-[12px] font-medium transition-colors ${
                                            selected
                                                ? 'bg-teal-tint border-teal/40 text-teal-ink'
                                                : 'bg-app-surface border-app-border text-app-secondary hover:text-app-primary'
                                        }`}
                                    >
                                        {m}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div>
                        <p className="font-mono text-[10.5px] font-medium uppercase tracking-wider text-app-muted mb-2">
                            Facilities &amp; amenities
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {FACILITY_OPTIONS.map((f) => {
                                const selected = values.facilities.includes(f);
                                return (
                                    <button
                                        key={f}
                                        type="button"
                                        aria-pressed={selected}
                                        onClick={() => toggleArrayItem('facilities', f)}
                                        className={`px-3 py-1.5 rounded-full border font-label text-[12px] font-medium transition-colors ${
                                            selected
                                                ? 'bg-teal-tint border-teal/40 text-teal-ink'
                                                : 'bg-app-surface border-app-border text-app-secondary hover:text-app-primary'
                                        }`}
                                    >
                                        {f}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </AccordionPanel>

            {/* 4. Canonical Website Theme Picker */}
            <AccordionPanel
                title="Website theme direction"
                subtitle="Choose one of KREVIORA's 7 canonical website themes"
                icon="palette"
                badge="Persisted"
                open={openMap.theme}
                onToggle={() => toggle('theme')}
            >
                <div className="pt-2">
                    <ThemePicker
                        selectedTheme={values.preferred_theme}
                        preferredColors={values.preferred_colors}
                        onSelectTheme={(id) => onFieldChange('preferred_theme', id)}
                        onChangeColors={(val) => onFieldChange('preferred_colors', val)}
                    />
                </div>
            </AccordionPanel>

            {/* 5. Website Objectives */}
            <AccordionPanel
                title="Website goals"
                subtitle="Help prioritize layout emphasis and calls to action"
                icon="flag"
                badge={values.objectives.length > 0 ? `${values.objectives.length} selected` : undefined}
                open={openMap.objectives}
                onToggle={() => toggle('objectives')}
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                    {OBJECTIVE_OPTIONS.map((obj) => {
                        const selected = values.objectives.includes(obj);
                        return (
                            <label
                                key={obj}
                                className={`flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 cursor-pointer transition-colors ${
                                    selected
                                        ? 'bg-teal-tint border-teal/40 text-app-primary'
                                        : 'bg-app-surface border-app-border text-app-secondary hover:bg-app-elevated'
                                }`}
                            >
                                <input
                                    type="checkbox"
                                    checked={selected}
                                    onChange={() => toggleArrayItem('objectives', obj)}
                                    className="h-4 w-4 rounded border-app-border text-teal focus:ring-teal/30"
                                />
                                <span className="font-label text-[12.5px] font-medium text-app-primary">{obj}</span>
                            </label>
                        );
                    })}
                </div>
            </AccordionPanel>
        </section>
    );
}
