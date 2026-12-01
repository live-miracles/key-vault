// Registers the service worker (frontend/sw.js) so Chrome and other browsers can install the site
// as an app, and tells the person when a newer version has arrived. The build turns it off for
// `npm run dev`, where a cached page would hide edits.
//
// The worker activates a new version straight away, but a page that is already open keeps running
// the old scripts. This notices that hand-over and offers a reload instead of reloading by itself,
// which could throw away a destination someone is half way through typing.

declare const __KEY_VAULT_SERVICE_WORKER__: boolean;

// Chrome checks sw.js when a page is opened, but an installed phone app is usually just suspended
// and resumed, so also check when it comes back to the foreground. Throttled so flipping between
// apps does not use the network every time.
export const UPDATE_CHECK_MIN_INTERVAL_MS = 15 * 60 * 1000;

// "Later" only snoozes the banner: a page still on the old version is reminded after this long.
export const UPDATE_REMINDER_INTERVAL_MS = 60 * 60 * 1000;

// How often an open page checks whether a snoozed reminder is due. A tab that stays visible never
// fires `visibilitychange`, so it needs a timer as well.
const REMINDER_POLL_MS = 60 * 1000;

// The part of ServiceWorkerContainer this needs, so tests can fake it.
export interface UpdateSource {
    readonly controller: unknown;
    addEventListener(type: 'controllerchange', listener: () => void): void;
}

// Calls `onUpdate` once when a different worker takes over a page that already had one. The very
// first install also fires `controllerchange` (the worker claims the page), but that is not an
// update, so it is ignored.
export function watchForControllerChange(source: UpdateSource, onUpdate: () => void): void {
    const hadController = Boolean(source.controller);
    let notified = false;
    source.addEventListener('controllerchange', () => {
        if (!hadController || notified) return;
        notified = true;
        onUpdate();
    });
}

export interface UpdateReminder {
    // The page is now known to be running old scripts: show the banner (once).
    markStale(): void;
    // Show the banner again if the page is stale, it is not already on screen and the snooze after
    // the last "Later" has run out.
    check(): void;
}

export function createUpdateReminder(
    show: (onDismiss: () => void) => void,
    now: () => number = Date.now,
    intervalMs: number = UPDATE_REMINDER_INTERVAL_MS,
): UpdateReminder {
    let stale = false;
    // Infinity while the banner is on screen, so it is not shown twice; a real time once the
    // person has dismissed it.
    let dueAt = Infinity;
    const present = () => {
        dueAt = Infinity;
        show(() => {
            dueAt = now() + intervalMs;
        });
    };
    return {
        markStale() {
            if (stale) return;
            stale = true;
            present();
        },
        check() {
            if (stale && now() >= dueAt) present();
        },
    };
}

// The banner is in index.html (#update-banner). Reload is the person's choice, never automatic.
function showUpdateBanner(onDismiss: () => void): void {
    const banner = document.getElementById('update-banner');
    if (!banner) return;
    banner.classList.remove('hidden');
    document
        .getElementById('update-reload-btn')
        ?.addEventListener('click', () => window.location.reload(), { once: true });
    document.getElementById('update-later-btn')?.addEventListener(
        'click',
        () => {
            banner.classList.add('hidden');
            onDismiss();
        },
        { once: true },
    );
}

export function registerServiceWorker(): void {
    if (!__KEY_VAULT_SERVICE_WORKER__ || !('serviceWorker' in navigator)) return;
    const container = navigator.serviceWorker;

    const reminder = createUpdateReminder(showUpdateBanner);
    watchForControllerChange(container, reminder.markStale);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reminder.check();
    });
    window.setInterval(reminder.check, REMINDER_POLL_MS);

    const register = () =>
        container
            .register('./sw.js')
            .then((registration) => {
                let lastCheck = Date.now();
                document.addEventListener('visibilitychange', () => {
                    if (document.visibilityState !== 'visible') return;
                    if (Date.now() - lastCheck < UPDATE_CHECK_MIN_INTERVAL_MS) return;
                    lastCheck = Date.now();
                    registration.update().catch(() => {});
                });
            })
            .catch((error) => console.warn('The app could not be made installable:', error));
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
}
