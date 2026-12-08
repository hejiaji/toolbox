import { resolveVideo } from "./providers";

const shareUrl = "https://www.tiktok.com/@creator/video/123";
const originalFetch = global.fetch;

function respond(payload) {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => payload });
}

afterEach(() => { global.fetch = originalFetch; });

it("uses the TikTok clean playback URL even when the provider offers a watermarked download", async () => {
  respond({ code: 0, data: { play: "https://cdn.example/clean.mp4", wmplay: "https://cdn.example/wm.mp4" } });
  const media = await resolveVideo({ platform: "tiktok", url: shareUrl });
  const request = new URL(global.fetch.mock.calls[0][0]);
  expect(request.origin).toBe("https://www.tikwm.com");
  expect(request.searchParams.get("url")).toBe(shareUrl);
  expect(media.url).toBe("https://cdn.example/clean.mp4");
  expect(media.alternatives).toEqual([]);
});

it("rejects a watermarked-only result and photo posts with a generated playback URL", async () => {
  const post = { platform: "tiktok", url: shareUrl };
  respond({ code: 0, data: { wmplay: "https://cdn.example/watermarked.mp4" } });
  await expect(resolveVideo(post)).rejects.toThrow(/watermark-free/);
  respond({ code: 0, data: { images: ["https://cdn.example/photo.jpg"], play: "https://cdn.example/slides.mp4" } });
  await expect(resolveVideo(post)).rejects.toThrow(/photo post/);
});

it("preserves the original Douyin URL for copying and distinct backup renditions for saving", async () => {
  const original = "https://cdn.example/original.mp4";
  const backup = "https://cdn.example/backup.mp4";
  respond({ code: 200, data: { url: original, video_backup: [{ url: original }, { url: backup }] } });
  const media = await resolveVideo({ platform: "douyin", url: "https://v.douyin.com/abc/" });
  expect(new URL(global.fetch.mock.calls[0][0]).origin).toBe("https://api.bugpk.com");
  expect(media.url).toBe(original);
  expect(media.alternatives).toEqual([backup]);
});
