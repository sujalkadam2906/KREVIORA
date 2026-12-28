import { Link } from '@inertiajs/react';
import { PropsWithChildren } from 'react';

export default function Guest({ children }: PropsWithChildren) {
    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center bg-light-surface-dim kreviora-grid-bg text-deep-navy font-body px-4 py-10 antialiased">
            <div className="mb-6 flex flex-col items-center gap-2">
                <Link href="/" className="flex items-center" aria-label="KREVIORA Home">
                    <img
                        src="/images/kreviora-logo.png"
                        alt="KREVIORA"
                        className="h-8 w-auto object-contain"
                    />
                </Link>
                <p className="font-label text-label-md text-light-on-surface-variant">
                    From business ideas to digital experiences
                </p>
            </div>

            <div className="w-full max-w-md overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface px-6 py-7 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.08)]">
                {children}
            </div>

            <Link
                href="/"
                className="mt-6 inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-deep-navy transition-colors"
            >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
                Back to homepage
            </Link>
        </div>
    );
}
