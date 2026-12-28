import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('password.email'));
    };

    return (
        <GuestLayout>
            <Head title="Forgot Password — KREVIORA" />

            <div className="mb-5">
                <h1 className="font-display text-headline-sm font-bold text-deep-navy">Reset your password</h1>
                <p className="mt-1.5 text-body-sm text-light-on-surface-variant leading-relaxed">
                    Enter the email address associated with your account and we will send you a password reset link.
                </p>
            </div>

            {status && (
                <div className="mb-4 rounded-md border border-success/25 bg-success-container px-4 py-3 text-body-sm text-on-success-container">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="email" className="block font-label text-label-md text-deep-navy mb-1.5">
                        Email address
                    </label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        autoFocus
                        autoComplete="username"
                        required
                        placeholder="you@company.com"
                        onChange={(e) => setData('email', e.target.value)}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 text-body-md text-deep-navy placeholder:text-light-outline focus:border-deep-navy focus:outline-none focus:ring-2 focus:ring-teal/25"
                    />
                    {errors.email && (
                        <p className="mt-1.5 text-body-sm text-error">{errors.email}</p>
                    )}
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                    <Link
                        href={route('login')}
                        className="font-label text-label-md text-teal-ink hover:underline"
                    >
                        Back to sign in
                    </Link>
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center justify-center rounded-md bg-deep-navy px-5 py-2.5 font-label text-label-lg text-white hover:bg-deep-navy/90 disabled:opacity-60 transition-colors"
                    >
                        {processing ? 'Sending…' : 'Send reset link'}
                    </button>
                </div>
            </form>
        </GuestLayout>
    );
}
