import { extractShareLinks } from "./shareLinks";

it("extracts posts in order from mixed share text with or without a scheme", () => {
  const message = [
    "My blog: https://example.com/blog",
    "6.28 复制打开抖音，看看这个视频：https://v.douyin.com/VeXgdE_QwTE/复制此链接",
    "TikTok (www.tiktok.com/@scout2015/video/6718335390845095173).",
    "另一个：vt.tiktok.com/ZShort/。",
    "https://www.tiktok.com/@猫/video/456。",
  ].join("\n");

  expect(extractShareLinks(message)).toEqual([
    { platform: "douyin", url: "https://v.douyin.com/VeXgdE_QwTE/" },
    { platform: "tiktok", url: "https://www.tiktok.com/@scout2015/video/6718335390845095173" },
    { platform: "tiktok", url: "https://vt.tiktok.com/ZShort/" },
    { platform: "tiktok", url: "https://www.tiktok.com/@%E7%8C%AB/video/456" },
  ]);
});

it("deduplicates an ID or short code even when links use different tracking parameters", () => {
  const message = [
    "http://www.douyin.com/user/abc?foo=one&amp;modal_id=123",
    "https://www.iesdouyin.com/share/video/123/?from=abc",
    "https://www.tiktok.com/t/ZAbc/?lang=en",
    "https://www.tiktok.com/t/ZAbc?lang=zh",
  ].join(" ");

  expect(extractShareLinks(message)).toEqual([
    { platform: "douyin", url: "https://www.douyin.com/user/abc?foo=one&modal_id=123" },
    { platform: "tiktok", url: "https://www.tiktok.com/t/ZAbc/?lang=en" },
  ]);
});

it("includes photo post links and ignores non-post routes and lookalike hosts", () => {
  const message = [
    "https://douyin.com/note/123,https://www.tiktok.com/@cat/photo/123",
    "https://douyin.com/user/someone",
    "https://www.tiktok.com/@cat",
    "https://www.tiktok.com.evil.example/@cat/video/123",
    "https://www.tiktok.com@evil.example/@cat/video/123",
    "https://example.com/?next=https://vt.tiktok.com/embedded/",
    "https://evil.v.douyin.com/Short/",
  ].join(" ");

  expect(extractShareLinks(message)).toEqual([
    { platform: "douyin", url: "https://douyin.com/note/123" },
    { platform: "tiktok", url: "https://www.tiktok.com/@cat/photo/123" },
  ]);
});
