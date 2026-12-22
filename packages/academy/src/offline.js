import { useEffect, useLayoutEffect, useState } from 'react';

const buildId = document.documentElement.dataset.version;
export const version = buildId ? 'v' + buildId.slice(0, 8) : '';
const service = navigator.serviceWorker;
const labels = {
    online: ['Online play only', '仅支持在线游玩'],
    checking: ['Checking offline play…', '正在检查离线功能…'],
    ready: ['Ready offline', '可以离线玩了'],
    failed: ['Offline setup failed', '离线准备失败'],
    retry: ['Reopen online to retry', '请联网后重新打开'],
};
let current = service ? 'checking' : 'online';

const listeners = new Set();

export function useOfflineLabel(t) {
    const [value, setValue] = useState(current);
    useEffect(() => {
        listeners.add(setValue);
        setValue(current);
        return () => listeners.delete(setValue);
    }, []);
    return t(...labels[value]);
}

function status(key) {
    current = key;
    listeners.forEach(update => update(key));
}

let registration;
let loadedWorker = service?.controller;
let atMenu = false;
let checking = false;
let reloading = false;

function applyUpdate() {
    if (!atMenu || document.hidden || reloading) return;
    // A different tab can activate a new worker while this child is playing.
    // Each tab reloads only when its own menu is visible.
    if (loadedWorker && service.controller && loadedWorker !== service.controller) {
        reloading = true;
        window.location.reload();
    } else {
        registration?.waiting?.postMessage('academy:activate');
    }
}

function watchInstall() {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener('statechange', () => {
        if (worker.state === 'installed') applyUpdate();
        if (worker.state === 'redundant' && !registration.active) status('failed');
    });
}

async function checkUpdates() {
    if (!service || !atMenu || document.hidden) return;
    applyUpdate();
    if (reloading || checking || registration?.waiting || registration?.installing) return;
    checking = true;
    try {
        if (!registration) {
            registration = await service.register('./sw.js', { updateViaCache: 'none' });
            registration.addEventListener('updatefound', watchInstall);
            watchInstall();
            applyUpdate();
        }
        if (current !== 'ready') registration.active?.postMessage('academy:check');
        if (navigator.onLine && registration.active && !registration.installing && !registration.waiting) {
            await registration.update();
        }
    } catch {
        // An update check can fail offline while the installed game still works.
        if (!registration && service.controller) service.controller.postMessage('academy:check');
        else if (!registration) status('online');
    } finally {
        checking = false;
    }
}

export function useMenuUpdates(open) {
    useLayoutEffect(() => {
        atMenu = open;
        checkUpdates();
        return () => { atMenu = false; };
    }, [open]);
}

if (service) {
    service.addEventListener('controllerchange', () => {
        // First installation takes control of the already current page.
        loadedWorker ??= service.controller;
        service.controller?.postMessage('academy:check');
        applyUpdate();
    });
    service.addEventListener('message', ({ data, source }) => {
        if (service.controller && source !== service.controller) return;
        if (data === 'academy:ready') status('ready');
        if (data === 'academy:unavailable') status('retry');
    });
    window.addEventListener('online', checkUpdates);
    document.addEventListener('visibilitychange', checkUpdates);
}
