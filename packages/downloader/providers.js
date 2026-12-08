import { resolveInstagramPhotos } from "./instagram";

const PROVIDERS = {
  douyin: { name: "BugPK", endpoint: "https://api.bugpk.com/api/douyin", successCode: 200 },
  tiktok: { name: "TikWM", endpoint: "https://www.tikwm.com/api/", successCode: 0 },
};

async function requestPost(provider, shareUrl, signal) {
  const endpoint = new URL(provider.endpoint);
  endpoint.searchParams.set("url", shareUrl);

  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener("abort", abort);
  const timeout = setTimeout(abort, 25000);

  try {
    const response = await fetch(endpoint.href, {
      signal: controller.signal,
      credentials: "omit",
      cache: "no-store",
    });
    if (response.status === 429) {
      throw new Error(`${provider.name} is rate limiting requests. Try again shortly.`);
    }
    if (!response.ok) {
      throw new Error(`${provider.name} returned HTTP ${response.status}. Try again later.`);
    }

    const payload = await response.json();
    if (String(payload?.code) !== String(provider.successCode)) {
      const reason = typeof payload?.msg === "string" && payload.msg.trim();
      throw new Error(reason ? `${provider.name}: ${reason}` : `${provider.name} could not resolve this post.`);
    }
    return payload.data || {};
  } catch (error) {
    if (signal?.aborted) throw error;
    if (controller.signal.aborted) throw new Error(`${provider.name} timed out. Try again.`);
    if (error instanceof TypeError) throw new Error(`Could not reach ${provider.name}. Try again.`);
    if (error instanceof SyntaxError) throw new Error(`${provider.name} returned an unreadable response.`);
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}

function mediaUrl(value, provider) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    // TikWM can return a media path relative to its own host.
    const base = provider === PROVIDERS.tiktok && value.startsWith("/") ? provider.endpoint : undefined;
    const url = new URL(value, base);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    if (/\.(?:m3u8|mpd)$/i.test(url.pathname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

export async function resolveVideo({ platform, url }, signal) {
  if (platform !== "douyin" && platform !== "tiktok") throw new Error("Unsupported video platform.");
  const provider = PROVIDERS[platform];
  const data = await requestPost(provider, url, signal);
  if (data.images?.length || ["image", "images", "live"].includes(data.type)) {
    throw new Error("This is a photo post. Paste a video post to get an MP4.");
  }

  // Use the providers' clean playback variants. TikWM's wmplay is watermarked.
  const candidates = platform === "tiktok" ? [data.play, data.hdplay] : [data.url];
  if (platform === "douyin" && Array.isArray(data.video_backup)) {
    candidates.push(...data.video_backup.map((variant) => variant?.url));
  }
  const links = candidates.map((candidate) => mediaUrl(candidate, provider)).filter(Boolean);
  const [primary, ...alternatives] = new Set(links);
  if (!primary) throw new Error(`${provider.name} did not return a watermark-free MP4 for this post.`);
  return { url: primary, alternatives, title: typeof data.title === "string" ? data.title : "" };
}

export async function resolvePost(post, signal, page) {
  if (post.platform === "instagram") return resolveInstagramPhotos(post, signal, page);
  const { url, alternatives, title } = await resolveVideo(post, signal);
  return { title, items: [{ type: "video", extension: "mp4", url, alternatives }] };
}
