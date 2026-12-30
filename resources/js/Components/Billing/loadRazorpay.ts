declare global {
    interface Window {
        Razorpay?: new (options: Record<string, any>) => {
            open: () => void;
            on: (event: string, cb: (resp: any) => void) => void;
        };
    }
}

let loadingPromise: Promise<boolean> | null = null;

/**
 * Lazily load Razorpay Standard Checkout script only when a user initiates
 * a real configured Test Mode checkout session.
 */
export function loadRazorpayCheckoutScript(): Promise<boolean> {
    if (typeof window === 'undefined') {
        return Promise.resolve(false);
    }
    if (window.Razorpay) {
        return Promise.resolve(true);
    }
    if (loadingPromise) {
        return loadingPromise;
    }

    loadingPromise = new Promise((resolve) => {
        const existing = document.querySelector('script[data-razorpay-checkout="true"]');
        if (existing) {
            existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
            existing.addEventListener('error', () => resolve(false), { once: true });
            return;
        }

        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        script.dataset.razorpayCheckout = 'true';
        script.onload = () => resolve(Boolean(window.Razorpay));
        script.onerror = () => {
            loadingPromise = null;
            resolve(false);
        };
        document.body.appendChild(script);
    });

    return loadingPromise;
}
