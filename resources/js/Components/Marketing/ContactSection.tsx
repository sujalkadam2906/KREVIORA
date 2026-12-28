import React, { FormEventHandler, useRef, useState } from 'react';
import { useInView } from '@/Components/Marketing/motionHooks';

const OWNER_EMAIL_PLACEHOLDER = '[OWNER_PUBLIC_EMAIL]';
const OWNER_PHONE_PLACEHOLDER = '[OWNER_PUBLIC_PHONE]';

export default function ContactSection() {
    const sectionRef = useRef<HTMLElement>(null);
    const isVisible = useInView(sectionRef);

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [businessType, setBusinessType] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [backendNotice, setBackendNotice] = useState(false);
    const [copied, setCopied] = useState(false);

    const handleSubmit: FormEventHandler = (e) => {
        e.preventDefault();
        setError(null);
        setBackendNotice(false);

        if (!name.trim() || !email.trim() || !message.trim()) {
            setError('Please complete your name, email address, and message before continuing.');
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setError('Please enter a valid email address.');
            return;
        }

        // Mail backend is not configured yet (MAIL_MAILER=log, no contact route).
        // Never fake a successful delivery; surface an honest notice instead.
        setBackendNotice(true);
    };

    const copyInquirySummary = async () => {
        const text = `Name: ${name}\nEmail: ${email}\nBusiness type: ${businessType || 'Not specified'}\n\n${message}`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2500);
        } catch {
            // Clipboard may be unavailable in restricted contexts
        }
    };

    return (
        <section
            ref={sectionRef}
            id="contact"
            className="scroll-mt-20 bg-light-surface-dim border-b border-light-outline-variant"
        >
            <div
                className={`max-w-[1280px] mx-auto px-5 sm:px-md lg:px-3xl py-16 sm:py-2xl lg:py-4xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start kreviora-reveal ${
                    isVisible ? 'is-visible' : ''
                }`}
            >
                {/* Direct Contact Details */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="space-y-2">
                        <span className="font-label text-label-md font-medium text-teal-ink">Contact &amp; enquiries</span>
                        <h2 className="font-display text-display-md-mobile lg:text-display-md font-bold text-deep-navy text-balance">
                            Let’s discuss your business website.
                        </h2>
                        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                            Reach out with questions about KREVIORA, custom workflows, or agency use cases.
                        </p>
                    </div>

                    <div className="space-y-3 pt-1">
                        <div className="kreviora-card-accent rounded-lg border border-light-outline-variant bg-light-surface p-4 flex items-center justify-between gap-4 overflow-hidden transition-all duration-200 hover:border-deep-navy/25">
                            <div className="min-w-0">
                                <p className="font-label text-[11px] font-medium uppercase tracking-wider text-light-on-surface-variant">Email</p>
                                <p className="font-mono text-[13px] text-deep-navy truncate mt-0.5">{OWNER_EMAIL_PLACEHOLDER}</p>
                            </div>
                            <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline-variant bg-light-surface-container-low font-mono text-[11px] text-light-on-surface-variant">
                                <span className="material-symbols-outlined text-[15px] text-teal-ink" aria-hidden="true">mail</span>
                                Pending
                            </span>
                        </div>

                        <div className="kreviora-card-accent rounded-lg border border-light-outline-variant bg-light-surface p-4 flex items-center justify-between gap-4 overflow-hidden transition-all duration-200 hover:border-deep-navy/25">
                            <div className="min-w-0">
                                <p className="font-label text-[11px] font-medium uppercase tracking-wider text-light-on-surface-variant">Phone</p>
                                <p className="font-mono text-[13px] text-deep-navy truncate mt-0.5">{OWNER_PHONE_PLACEHOLDER}</p>
                            </div>
                            <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline-variant bg-light-surface-container-low font-mono text-[11px] text-light-on-surface-variant">
                                <span className="material-symbols-outlined text-[15px] text-teal-ink" aria-hidden="true">call</span>
                                Pending
                            </span>
                        </div>
                    </div>

                    <p className="font-body text-body-sm text-light-on-surface-variant">
                        Direct public contact values are placeholders pending verified owner details.
                    </p>
                </div>

                {/* Enquiry Form */}
                <div className="lg:col-span-7">
                    <form
                        onSubmit={handleSubmit}
                        noValidate
                        className="rounded-xl border border-light-outline-variant bg-light-surface p-6 sm:p-8 space-y-5 shadow-[0_18px_42px_-20px_rgba(15,23,42,0.12)]"
                    >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="contact-name" className="block font-label text-label-md font-medium text-deep-navy mb-1.5">
                                    Full name
                                </label>
                                <input
                                    id="contact-name"
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Your name"
                                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25"
                                />
                            </div>
                            <div>
                                <label htmlFor="contact-email" className="block font-label text-label-md font-medium text-deep-navy mb-1.5">
                                    Email address
                                </label>
                                <input
                                    id="contact-email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@company.com"
                                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25"
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="contact-business" className="block font-label text-label-md font-medium text-deep-navy mb-1.5">
                                Business or industry <span className="font-normal text-light-on-surface-variant">(optional)</span>
                            </label>
                            <input
                                id="contact-business"
                                type="text"
                                value={businessType}
                                onChange={(e) => setBusinessType(e.target.value)}
                                placeholder="e.g., Bakery, Interior studio, Manufacturing, SaaS"
                                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25"
                            />
                        </div>

                        <div>
                            <label htmlFor="contact-message" className="block font-label text-label-md font-medium text-deep-navy mb-1.5">
                                Message
                            </label>
                            <textarea
                                id="contact-message"
                                rows={4}
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Tell us about your website goals or questions…"
                                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25"
                            />
                        </div>

                        {error && (
                            <div role="alert" className="rounded-md border border-error/30 bg-error-container px-4 py-3 font-body text-body-sm text-on-error-container">
                                {error}
                            </div>
                        )}

                        {backendNotice && (
                            <div role="status" className="rounded-md border border-warning/30 bg-warning-container px-4 py-3.5 font-body text-body-sm text-on-warning-container space-y-2.5">
                                <p className="font-semibold">
                                    Automated enquiry delivery is not yet configured on this server.
                                </p>
                                <p>
                                    No message was sent. Configure a mail driver and contact endpoint to enable direct submissions, or copy your message summary below to send manually.
                                </p>
                                <button
                                    type="button"
                                    onClick={copyInquirySummary}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white border border-warning/30 font-label text-label-sm font-medium text-deep-navy hover:bg-light-surface-dim"
                                >
                                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                        {copied ? 'check' : 'content_copy'}
                                    </span>
                                    {copied ? 'Copied summary' : 'Copy inquiry summary'}
                                </button>
                            </div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                                No automated emails are sent until mail delivery is configured.
                            </p>
                            <button
                                type="submit"
                                className="inline-flex items-center justify-center gap-2 rounded-md bg-deep-navy px-6 py-3 min-h-[44px] font-label text-label-lg font-medium text-white hover:bg-deep-navy/90 transition-colors shrink-0"
                            >
                                <span>Send enquiry</span>
                                <span className="material-symbols-outlined text-[18px] text-mint" aria-hidden="true">send</span>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </section>
    );
}
