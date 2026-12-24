// Keep network and installation work out of the flight loop.
export function setupOffline(atMenu, canReload) {
    const badge = document.querySelector('#offline');
    const service = navigator.serviceWorker;
    const scope = new URL('./', import.meta.url).href;
    const script = scope + 'sw.js';
    let registration, checking = false, reloadPending = false, reloading = false;

    function status(text, ready = false) {
        badge.textContent = text;
        badge.classList.toggle('ready', ready);
    }
    function incomplete() {
        status('Offline setup incomplete · Reopen online');
    }
    if (!service) {
        status('Online play only');
        return () => {};
    }
    let controller = service.controller;

    function applyUpdate() {
        if (reloading || !atMenu() || document.hidden || (!registration?.waiting && !reloadPending)) return;
        if (!canReload()) {
            status('Update ready · Reopen to apply');
            return;
        }
        status('Updating…');
        if (reloadPending) {
            reloading = true;
            window.location.reload();
        } else {
            registration.waiting.postMessage('patrol:activate');
        }
    }

    function changed({ target: worker }) {
        if (worker.state === 'installed' && registration.active) applyUpdate();
        if (worker.state === 'activated') worker.postMessage('patrol:check');
        if (worker.state === 'redundant' && !registration.active) incomplete();
    }

    function watchInstall() {
        registration.installing?.addEventListener('statechange', changed);
    }

    async function check() {
        if (checking || reloading) return;
        checking = true;
        try {
            // An existing registration can answer even if the device is completely offline.
            let current = await service.getRegistration(scope);
            if (current?.scope !== scope || !(current.active || current.installing || current.waiting)) {
                status('Saving for offline play…');
                current = await service.register(script, { scope, updateViaCache: 'none' });
            }
            if (registration !== current) {
                registration = current;
                registration.addEventListener('updatefound', watchInstall);
                watchInstall();
            }
            const { active, waiting, installing } = registration;
            if (active?.state === 'activated') active.postMessage('patrol:check');
            else active?.addEventListener('statechange', changed);
            applyUpdate();
            if (active && !waiting && !installing && !reloadPending && navigator.onLine) {
                registration.update().catch(() => {});
            }
        } catch {
            incomplete();
        } finally {
            checking = false;
        }
    }

    service.addEventListener('message', event => {
        if (event.source !== registration?.active || reloadPending || registration.waiting) return;
        if (event.data === 'patrol:ready') status('Ready offline', true);
        if (event.data === 'patrol:incomplete') incomplete();
    });
    service.addEventListener('controllerchange', () => {
        // First install can take control immediately. A new release must wait for home.
        if (controller?.scriptURL === script && service.controller && controller !== service.controller) {
            reloadPending = true;
        }
        controller = service.controller;
        applyUpdate();
    });
    if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) {
        navigator.storage?.persist?.().catch(() => {});
    }
    window.addEventListener('online', check);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    check();
    return check;
}
