import { Blob as NodeBlob } from "buffer";
import { downloadMedia } from "./mediaActions";

const original = { fetch: global.fetch, Blob: global.Blob };
const primary = "https://original.example/video";
const backup = "https://backup.example/video";

function mediaResponse(bytes, mime = "video/mp4") {
  const read = jest.fn()
    .mockResolvedValueOnce({ done: false, value: bytes })
    .mockResolvedValueOnce({ done: true });
  return {
    status: 200,
    headers: { get: name => name === "content-type" ? mime : String(bytes.length) },
    body: { getReader: () => ({ read, releaseLock: jest.fn() }) },
  };
}

beforeEach(() => {
  global.Blob = NodeBlob;
  global.fetch = jest.fn();
  URL.createObjectURL = jest.fn(() => "blob:local-mp4");
  URL.revokeObjectURL = jest.fn();
  jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
});

afterEach(() => {
  global.Blob = original.Blob;
  global.fetch = original.fetch;
  delete URL.createObjectURL;
  delete URL.revokeObjectURL;
  jest.restoreAllMocks();
});

it("downloads a clean backup when the primary blocks cross-origin reads", async () => {
  const bytes = Uint8Array.from([0, 0, 0, 16, 102, 116, 121, 112, 105, 115, 111, 109]);
  global.fetch.mockRejectedValueOnce(new TypeError("CORS")).mockResolvedValueOnce(mediaResponse(bytes));
  const controller = new AbortController();
  const ready = jest.fn();
  const outcome = await downloadMedia({ type: "video", url: primary, alternatives: [backup] }, "video.mp4", {
    onReady: ready, signal: controller.signal,
  });
  expect(outcome).toBe("started");
  expect(global.fetch).toHaveBeenNthCalledWith(2, backup, expect.objectContaining({ referrerPolicy: "no-referrer" }));
  expect(ready).toHaveBeenCalledWith("blob:local-mp4", "video.mp4");
  expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledTimes(1);
  controller.abort();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:local-mp4");
});

it("offers the original link when a CDN serves an HTML body labelled as a video", async () => {
  global.fetch.mockResolvedValueOnce(mediaResponse(Buffer.from("<!DOCTYPE html><title>Unavailable</title>")));
  expect(await downloadMedia({ type: "video", url: primary }, "video.mp4")).toBe("open");
  expect(URL.createObjectURL).not.toHaveBeenCalled();
});

it.each([
  ["image/jpeg", "jpg", "ffd8ffe000104a464946000101"],
  ["image/png", "png", "89504e470d0a1a0a0000000d49484452"],
  ["image/webp", "webp", "524946460c0000005745425056503820"],
  ["image/avif", "avif", "00000018667479706d6966310000000061766966"],
])("saves %s with the extension determined from its bytes", async (mime, extension, header) => {
  global.fetch.mockResolvedValueOnce(mediaResponse(Buffer.from(header, "hex"), "application/octet-stream"));
  const ready = jest.fn();
  const controller = new AbortController();
  const outcome = await downloadMedia({ type: "image", url: primary }, "Instagram-2.jpg", {
    onReady: ready, signal: controller.signal,
  });
  expect(outcome).toBe("started");
  expect(ready).toHaveBeenCalledWith("blob:local-mp4", "Instagram-2." + extension);
  expect(URL.createObjectURL.mock.calls[0][0].type).toBe(mime);
  expect(HTMLAnchorElement.prototype.click.mock.instances[0].download).toBe("Instagram-2." + extension);
  controller.abort();
});

it("reports a carousel video when a photo is requested and the generic response contains MP4 bytes", async () => {
  const bytes = Buffer.from("000000146674797069736f6d00000000", "hex");
  global.fetch.mockResolvedValueOnce(mediaResponse(bytes, "application/octet-stream"));
  expect(await downloadMedia({ type: "image", url: primary }, "photo.jpg")).toBe("not-image");
  expect(URL.createObjectURL).not.toHaveBeenCalled();
});

it("falls back to browser navigation when the image redirect blocks cross-origin reads", async () => {
  global.fetch.mockRejectedValueOnce(new TypeError("CORS"));
  expect(await downloadMedia({ type: "image", url: primary }, "photo.jpg")).toBe("open");
  expect(URL.createObjectURL).not.toHaveBeenCalled();
});
