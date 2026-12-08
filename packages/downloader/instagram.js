// OGInstagram's public direct-media links redirect to Instagram's CDN. Redirect
// Check can follow those redirects from a static site and report the media MIME.
const CHECK_URL = "https://www.redirectcheck.org/api/check";
const MAX_ITEMS = 20;
const PAGE_SIZE = 4;
const IMAGE_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

function publicUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password && !url.port) return url;
  } catch {
    // A failed lookup can omit the canonical URL or final URL.
  }
  return null;
}

function instagramUrl(value) {
  const url = publicUrl(value);
  return url && /^(www\.)?instagram\.com$/.test(url.hostname) ? url : null;
}

function providerUrl(host, path, index) {
  const url = new URL(path, host);
  url.searchParams.set("img_index", index);
  return url.href;
}

async function trace(urls, method, signal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener("abort", abort);
  const timer = setTimeout(abort, 30000);
  try {
    const response = await fetch(CHECK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
      body: JSON.stringify({ urls, method, followMetaRefresh: false }),
      signal: controller.signal,
    });
    if (response.status === 429) throw new Error("The Instagram photo service is busy. Try again later.");
    if (!response.ok) throw new Error(`The Instagram photo service returned HTTP ${response.status}. Try again later.`);
    const { results } = await response.json();
    if (!Array.isArray(results)) throw new Error("The Instagram photo service returned an unreadable response.");
    return urls.map(url => results.find(entry => entry?.url === url && !entry.error)?.final_result);
  } catch (error) {
    if (signal?.aborted) throw error;
    if (controller.signal.aborted) throw new Error("The Instagram photo lookup timed out. Try again.");
    if (error instanceof TypeError) throw new Error("Could not reach the Instagram photo service. Try again.");
    if (error instanceof SyntaxError) throw new Error("The Instagram photo service returned an unreadable response.");
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

function readMedia(result) {
  const url = publicUrl(result?.final_url);
  if (!url || !/(^|\.)(cdninstagram\.com|fbcdn\.net)$/.test(url.hostname)) return null;
  if (![200, 206].includes(result.status_code)) return null;
  if (typeof result.content_type !== "string") return null;
  const mime = result.content_type.split(";")[0].trim().toLowerCase();
  if (mime.startsWith("video/")) return { type: "video", url };
  if (mime.startsWith("image/") && IMAGE_EXTENSIONS[mime]) return { type: "image", url, extension: IMAGE_EXTENSIONS[mime] };
  return null;
}

async function discoverGallery(postUrl, signal) {
  // OGInstagram puts the selected position in its canonical link. Asking for
  // one past Instagram's limit yields the actual last position in a valid
  // album. Unavailable-post cards echo the requested index instead.
  const card = providerUrl("https://oginstagram.com", postUrl.pathname, MAX_ITEMS + 1);
  const [result] = await trace([card], "GET", signal);
  const canonical = instagramUrl(result?.canonical);
  const path = canonical?.pathname;
  const total = Number(canonical?.searchParams.get("img_index"));
  const isShare = postUrl.pathname.startsWith("/share/");
  if (isShare && /^\/reels?\//.test(path || "")) {
    throw new Error("This Instagram share link points to a Reel. Paste a photo post link.");
  }
  if (result?.status_code !== 200 || !/^\/p\/[\w-]+\/$/.test(path || "")
      || (!isShare && path !== postUrl.pathname) || !Number.isInteger(total) || total < 1 || total > MAX_ITEMS) {
    throw new Error(isShare
      ? "Open the shared post in Instagram and paste its instagram.com/p/ link."
      : "Could not read this Instagram post. Check that it is public and try again.");
  }
  return { path, total };
}

export async function resolveInstagramPhotos({ url }, signal, page) {
  const source = instagramUrl(url);
  if (!source || !/^\/(?:p|share(?:\/p)?)\/[\w-]+\/$/.test(source.pathname)) {
    throw new Error("Paste a public Instagram photo post link.");
  }
  const selection = source.searchParams.get("img_index");
  if (selection !== null && (!/^[1-9]\d*$/.test(selection) || Number(selection) > MAX_ITEMS)) {
    throw new Error("The Instagram link contains an invalid photo number.");
  }
  const { path, total } = page || await discoverGallery(source, signal);
  const start = Number(selection || page?.index || 1);
  if (start > total) throw new Error(`This Instagram post has only ${total} item${total === 1 ? "" : "s"}.`);
  const end = selection ? start : Math.min(start + PAGE_SIZE - 1, total);
  const positions = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  // OGInstagram can expose a cover by itself when full media is unavailable.
  // A complete single repeats its actual file at position two. A cover-only
  // response redirects position two back to an HTML page.
  const checked = total === 1 ? [1, 2] : positions;
  const links = checked.map(index => providerUrl("https://d.oginstagram.com", path, index));
  const media = (await trace(links, "HEAD", signal)).map(readMedia);
  if (total === 1 && (!media[0] || media[0].url.pathname !== media[1]?.url.pathname)) {
    throw new Error("Could not verify the original Instagram photo. Check that the post is public and try again.");
  }
  const items = [];
  const unavailable = [];
  let videos = 0;
  positions.forEach((index, i) => {
    const item = media[i];
    if (!item) unavailable.push(index);
    else if (item.type === "video") videos++;
    else items.push({ type: "image", url: item.url.href, index, label: `Photo ${index}`, extension: item.extension });
  });
  const nextPage = !selection && end < total ? { path, total, index: end + 1 } : null;
  const notes = [];
  if (videos) notes.push(`Skipped ${videos} video${videos === 1 ? "" : "s"}.`);
  if (unavailable.length) notes.push(`Could not verify item${unavailable.length === 1 ? "" : "s"} ${unavailable.join(", ")}. Try again later.`);
  if (!items.length && !nextPage && !page) {
    if (unavailable.length) throw new Error(notes.join(" "));
    throw new Error(selection ? "The selected Instagram item is a video." : "This Instagram post contains only videos.");
  }
  return { title: "", items, nextPage, notice: notes.join(" ") };
}
