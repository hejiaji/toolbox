// Match the URL's ASCII characters and TikTok's /@handle/ segment, which can be Unicode.
// This leaves punctuation and adjacent Chinese share instructions outside the URL.
const LINK_CANDIDATES = /\b(?:https?:\/\/|(?:[\w-]+\.)+[a-z]{2,}\/)(?:@[^\s/]+\/|[\w./~%:?&#=+@-])*/gi;
const SHORT_HOSTS = new Map([
  ["v.douyin.com", "douyin"],
  ["vm.tiktok.com", "tiktok"],
  ["vt.tiktok.com", "tiktok"],
]);

function identifyPost(url) {
  const host = url.hostname;
  const path = url.pathname.replace(/\/$/, "");
  const shortPlatform = SHORT_HOSTS.get(host);
  if (shortPlatform && /^\/[\w-]+$/.test(path)) {
    return { platform: shortPlatform, key: host + path };
  }

  if (/^(?:www\.)?(?:douyin|iesdouyin)\.com$/.test(host)) {
    const post = path.match(/^\/(?:share\/)?(?:video|note|slides)\/(\d+)$/);
    const id = post ? post[1] : url.searchParams.get("modal_id");
    if (id && /^\d+$/.test(id)) return { platform: "douyin", key: id };
  }

  if (/^(?:(?:www|m)\.)?tiktok\.com$/.test(host)) {
    if (/^\/t\/[\w-]+$/.test(path)) return { platform: "tiktok", key: path };
    const post = path.match(/^\/(?:@[\w.%-]+\/|share\/)?(?:video|photo)\/(\d+)$/)
      || path.match(/^\/v\/(\d+)\.html$/);
    if (post) return { platform: "tiktok", key: post[1] };
  }

  if (/^(?:www\.)?(?:instagram\.com|instagr\.am)$/.test(host)) {
    const post = path.match(/^\/(?:[\w.]+\/)?p\/([\w-]+)$/);
    const share = path.match(/^\/share\/(?:p\/)?[\w-]+$/);
    if (!post && !share) return null;
    // Instagram's opaque /share/p/ code is distinct from a public post shortcode.
    const canonical = new URL((share ? path : "/p/" + post[1]) + "/", "https://www.instagram.com");
    const index = url.searchParams.get("img_index");
    if (index) canonical.searchParams.set("img_index", index);
    return { platform: "instagram", key: canonical.href, canonicalUrl: canonical.href };
  }
  return null;
}

export function extractShareLinks(text) {
  const results = [];
  const seen = new Set();
  const candidates = text.replace(/&amp;/gi, "&").match(LINK_CANDIDATES) || [];

  for (const raw of candidates) {
    const candidate = raw.replace(/[.?]+$/, "");
    let url;
    try {
      url = new URL(/^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`);
    } catch {
      continue;
    }
    if (url.username || url.password || url.port) continue;
    const post = identifyPost(url);
    if (!post) continue;
    const key = `${post.platform}:${post.key}`;
    if (seen.has(key)) continue;
    seen.add(key);
    url.protocol = "https:";
    url.hash = "";
    results.push({ platform: post.platform, url: post.canonicalUrl || url.href });
  }
  return results;
}
