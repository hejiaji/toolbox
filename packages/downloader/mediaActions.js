// Larger files can be saved by opening the media directly in the browser.
const MAX_BUFFERED_BYTES = 64 * 1024 * 1024;
const DOWNLOAD_IDLE_MS = 30000;
const EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "video/mp4": "mp4",
};

export async function copyMediaUrl(url) {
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
      throw new Error("Select and copy the media link.");
    }
  } finally {
    field.remove();
    previousFocus?.focus?.();
  }
}

function mediaType(bytes) {
  if (bytes.length < 12) return null;
  const header = String.fromCharCode(...bytes);
  if (header.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (header.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  if (header.startsWith("RIFF") && header.startsWith("WEBPVP", 8)) return "image/webp";
  if (header.slice(4, 8) !== "ftyp") return null;
  const brand = header.slice(8, 12);
  if (brand === "avif" || brand === "avis") return "image/avif";
  if (brand === "mif1" || brand === "msf1") {
    // AVIF sometimes uses the generic HEIF brand with AVIF as a compatible brand.
    for (let offset = 16; offset + 4 <= bytes.length; offset += 4) {
      if (["avif", "avis"].includes(header.slice(offset, offset + 4))) return "image/avif";
    }
    return null;
  }
  if (/^hei[cxms]$/.test(brand)) return null;
  return "video/mp4";
}

async function fetchMedia(url, kind, signal, resetIdleTimer) {
  const response = await fetch(url, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
  resetIdleTimer();
  const size = Number(response.headers.get("content-length"));
  const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (response.status !== 200) {
    await response.body?.cancel();
    return null;
  }
  const isVideo = type?.startsWith("video/") || type === "application/mp4";
  if (kind === "image" && isVideo) {
    await response.body?.cancel();
    return "not-image";
  }
  const mediaMime = kind === "image" ? type?.startsWith("image/") : isVideo;
  if (size > MAX_BUFFERED_BYTES || (type && !mediaMime && type !== "application/octet-stream")) {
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

  const blob = new Blob(chunks);
  const bytes = new Uint8Array(await blob.slice(0, 64).arrayBuffer());
  const detected = mediaType(bytes);
  if (!detected) return null;
  if (kind === "image" && detected === "video/mp4") return "not-image";
  if (kind === "video" && detected !== "video/mp4") return null;
  return blob.slice(0, blob.size, detected);
}

async function prepareMedia(item, signal) {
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
    let fallback = null;
    for (const url of new Set([item.url, ...(item.alternatives || [])])) {
      resetIdleTimer();
      try {
        const result = await fetchMedia(url, item.type, transfer.signal, resetIdleTimer);
        if (result === "not-image") fallback = result;
        else if (result) return result;
      } catch (error) {
        if (signal?.aborted) throw error;
        if (transfer.signal.aborted) return fallback;
        // A CDN may allow navigation while blocking a cross-origin fetch.
      }
    }
    return fallback;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

export async function downloadMedia(item, filename, { signal, onReady } = {}) {
  const blob = await prepareMedia(item, signal);
  if (signal?.aborted) throw new DOMException("Download cancelled.", "AbortError");
  if (blob === "not-image") return blob;
  if (!blob) return "open";

  const localUrl = URL.createObjectURL(blob);
  const release = () => URL.revokeObjectURL(localUrl);
  if (onReady && signal) {
    signal.addEventListener("abort", release, { once: true });
  } else {
    window.setTimeout(release, 60000);
  }
  const stem = (filename || (item.type === "image" ? "photo" : "video"))
    .replace(/\.(mp4|jpe?g|png|webp|avif)$/i, "");
  const actualFilename = stem + "." + EXTENSIONS[blob.type];
  onReady?.(localUrl, actualFilename);

  const link = document.createElement("a");
  link.href = localUrl;
  link.download = actualFilename;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
  }
  return "started";
}
