// Larger files can be saved by opening the CDN link in the browser's player.
const MAX_BUFFERED_BYTES = 64 * 1024 * 1024;
const DOWNLOAD_IDLE_MS = 30000;

export async function copyMp4Url(url) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      return;
    } catch {
      // Some in-app browsers only support copying from a selected text field.
    }
  }

  const previousFocus = document.activeElement;
  const field = document.createElement("textarea");
  field.value = url;
  field.readOnly = true;
  field.style.cssText = "position:fixed;top:0;left:-9999px;font-size:16px";
  document.body.appendChild(field);
  try {
    field.focus();
    field.select();
    field.setSelectionRange(0, url.length);
    if (!document.execCommand?.("copy")) {
      throw new Error("Select and copy the MP4 link.");
    }
  } finally {
    field.remove();
    previousFocus?.focus?.();
  }
}

async function fetchMp4(url, signal, resetIdleTimer) {
  const response = await fetch(url, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
  resetIdleTimer();
  const size = Number(response.headers.get("content-length"));
  const type = response.headers.get("content-type")?.split(";")[0].trim();
  if (
    response.status !== 200 ||
    size > MAX_BUFFERED_BYTES ||
    (type && !["video/mp4", "application/mp4", "application/octet-stream"].includes(type))
  ) {
    await response.body?.cancel();
    return null;
  }

  // Count the actual bytes as well. Some CDNs omit the Content-Length header.
  const reader = response.body?.getReader();
  if (!reader) return null;
  const chunks = [];
  let received = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      resetIdleTimer();
      received += value.byteLength;
      if (received > MAX_BUFFERED_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const blob = new Blob(chunks, { type: "video/mp4" });
  if (received < 12 || (await blob.slice(4, 8).text()) !== "ftyp") return null;
  return blob;
}

async function prepareMp4(candidates, signal) {
  const transfer = new AbortController();
  const abort = () => transfer.abort();
  let timer;
  function resetIdleTimer() {
    clearTimeout(timer);
    timer = setTimeout(abort, DOWNLOAD_IDLE_MS);
  }
  if (signal?.aborted) throw new DOMException("Download cancelled.", "AbortError");
  signal?.addEventListener("abort", abort, { once: true });
  try {
    for (const url of new Set(candidates)) {
      resetIdleTimer();
      try {
        const blob = await fetchMp4(url, transfer.signal, resetIdleTimer);
        if (blob) return blob;
      } catch (error) {
        if (signal?.aborted) throw error;
        if (transfer.signal.aborted) return null;
        // A CDN may allow navigation while blocking a cross-origin fetch.
      }
    }
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

export async function downloadMp4(url, filename, { alternateUrls = [], signal, onReady } = {}) {
  const blob = await prepareMp4([url, ...alternateUrls], signal);
  if (signal?.aborted) throw new DOMException("Download cancelled.", "AbortError");
  if (!blob) return "open";

  const localUrl = URL.createObjectURL(blob);
  const release = () => URL.revokeObjectURL(localUrl);
  if (onReady && signal) {
    signal.addEventListener("abort", release, { once: true });
  } else {
    window.setTimeout(release, 60000);
  }
  onReady?.(localUrl);

  const link = document.createElement("a");
  link.href = localUrl;
  link.download = filename || "video.mp4";
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
  }
  return "started";
}
