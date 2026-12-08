import { Blob as NodeBlob } from "buffer";
import { downloadMp4 } from "./mediaActions";

const original = { fetch: global.fetch, Blob: global.Blob };
const primary = "https://original.example/video";
const backup = "https://backup.example/video";

function videoResponse(bytes) {
  const read = jest.fn()
    .mockResolvedValueOnce({ done: false, value: bytes })
    .mockResolvedValueOnce({ done: true });
  return {
    status: 200,
    headers: { get: name => name === "content-type" ? "video/mp4" : String(bytes.length) },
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
  global.fetch.mockRejectedValueOnce(new TypeError("CORS")).mockResolvedValueOnce(videoResponse(bytes));
  const controller = new AbortController();
  const ready = jest.fn();
  const outcome = await downloadMp4(primary, "video.mp4", {
    alternateUrls: [backup], onReady: ready, signal: controller.signal,
  });
  expect(outcome).toBe("started");
  expect(global.fetch).toHaveBeenNthCalledWith(2, backup, expect.objectContaining({ referrerPolicy: "no-referrer" }));
  expect(ready).toHaveBeenCalledWith("blob:local-mp4");
  expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledTimes(1);
  controller.abort();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:local-mp4");
});

it("offers the original link when a CDN serves an HTML body labelled as a video", async () => {
  global.fetch.mockResolvedValueOnce(videoResponse(Buffer.from("<!DOCTYPE html><title>Unavailable</title>")));
  expect(await downloadMp4(primary, "video.mp4")).toBe("open");
  expect(URL.createObjectURL).not.toHaveBeenCalled();
});
