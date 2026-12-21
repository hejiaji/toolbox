import { useEffect, useState } from 'react';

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

async function prepare() {
    try {
        const registration = await service.register('./sw.js', { updateViaCache: 'none' });
        const worker = registration.active || registration.installing || registration.waiting;
        function check() {
            if (worker.state !== 'activated' && worker.state !== 'redundant') return;
            worker.removeEventListener('statechange', check);
            if (worker.state === 'activated') worker.postMessage('academy:check');
            else status('failed');
        }
        worker.addEventListener('statechange', check);
        check();
    } catch {
        status('online');
    }
}

if (service) {
    service.addEventListener('controllerchange', () => service.controller?.postMessage('academy:check'));
    service.addEventListener('message', ({ data, source }) => {
        if (service.controller && source !== service.controller) return;
        if (data === 'academy:ready') status('ready');
        if (data === 'academy:unavailable') status('retry');
    });
    prepare();
    window.addEventListener('online', prepare);
}
