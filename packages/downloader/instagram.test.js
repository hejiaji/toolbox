import { resolveInstagramPhotos } from "./instagram";

const post = { platform: "instagram", url: "https://www.instagram.com/p/sample/" };
const originalFetch = global.fetch;
const photo = index => ({
  status_code: 200,
  final_url: `https://scontent.cdninstagram.com/v/photo${index}.jpg?sig=${index}`,
  content_type: "image/jpeg",
});
const video = { status_code: 200, final_url: "https://video.xx.fbcdn.net/v/clip.mp4", content_type: "video/mp4" };
const html = { status_code: 200, final_url: post.url, content_type: "text/html" };

function mockGallery(total, files, canonicalPath = "/p/sample/") {
  global.fetch = jest.fn(async (_, { body }) => {
    const { method, urls } = JSON.parse(body);
    const results = urls.map(url => {
      const position = Number(new URL(url).searchParams.get("img_index"));
      const result = method === "GET"
        ? { status_code: 200, canonical: `https://www.instagram.com${canonicalPath}?img_index=${total}` }
        : files[position - 1];
      return { url, final_result: result };
    });
    // Even an out-of-order bulk response must keep Instagram's positions.
    return { ok: true, json: async () => ({ results: results.reverse() }) };
  });
}

function requestedLinks() {
  return global.fetch.mock.calls.map(([, request]) => JSON.parse(request.body).urls);
}

afterEach(() => { global.fetch = originalFetch; });

it("returns an actual single photo and rejects a cover-only provider fallback", async () => {
  mockGallery(1, [photo(1), { ...photo(1), final_url: photo(1).final_url + "&renewed=1" }]);
  const result = await resolveInstagramPhotos(post);
  expect(result.items).toEqual([{ type: "image", index: 1, label: "Photo 1", extension: "jpg", url: photo(1).final_url }]);
  expect(result.nextPage).toBeNull();
  expect(requestedLinks()).toHaveLength(2);
  mockGallery(1, [photo(1), html]);
  await expect(resolveInstagramPhotos(post)).rejects.toThrow(/original Instagram photo/);
});

it("keeps carousel order, skips videos and continues beyond the first page", async () => {
  mockGallery(5, [photo(1), video, photo(3), photo(4), photo(5)]);
  const first = await resolveInstagramPhotos(post);
  expect(first.items.map(item => item.index)).toEqual([1, 3, 4]);
  expect(first.notice).toMatch(/Skipped 1 video/);
  const second = await resolveInstagramPhotos(post, undefined, first.nextPage);
  expect(second.items.map(item => item.index)).toEqual([5]);
  expect(second.nextPage).toBeNull();
  expect(requestedLinks().map(links => links.length)).toEqual([1, 4, 1]);
});

it("resolves an opaque share to its public post and honors a selected carousel position", async () => {
  mockGallery(3, [photo(1), photo(2), video]);
  const share = "https://www.instagram.com/share/p/OPAQUE/";
  const { items, nextPage } = await resolveInstagramPhotos({ url: share + "?img_index=2" });
  expect(items.map(item => item.url)).toEqual([photo(2).final_url]);
  expect(nextPage).toBeNull();
  expect(requestedLinks()[0][0]).toContain("oginstagram.com/share/p/OPAQUE/");
  expect(requestedLinks()[1]).toEqual(["https://d.oginstagram.com/p/sample/?img_index=2"]);
  await expect(resolveInstagramPhotos({ url: share + "?img_index=3" })).rejects.toThrow(/is a video/);
  await expect(resolveInstagramPhotos({ url: share + "?img_index=4" })).rejects.toThrow(/only 3 items/);
});

it("rejects private posts, profile shares, and invalid positions", async () => {
  mockGallery(21, []);
  await expect(resolveInstagramPhotos(post)).rejects.toThrow(/public/);
  mockGallery(1, [photo(1)], "/username/");
  await expect(resolveInstagramPhotos({ url: "https://www.instagram.com/share/token/" })).rejects.toThrow(/instagram\.com\/p\//);
  await expect(resolveInstagramPhotos({ url: post.url + "?img_index=0" })).rejects.toThrow(/invalid photo number/);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

it("shows verified photos if other carousel items cannot be verified", async () => {
  mockGallery(3, [photo(1), { ...photo(2), final_url: "https://cdninstagram.com.evil.example/photo.jpg" }, html]);
  const result = await resolveInstagramPhotos(post);
  expect(result.items.map(item => item.url)).toEqual([photo(1).final_url]);
  expect(result.notice).toMatch(/items 2, 3/);
});

it("explains lookup limits and preserves cancellation", async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 429 });
  await expect(resolveInstagramPhotos(post)).rejects.toThrow(/busy/);
  const controller = new AbortController();
  controller.abort();
  global.fetch = jest.fn(async (_, { signal }) => {
    expect(signal.aborted).toBe(true);
    throw new DOMException("Aborted", "AbortError");
  });
  await expect(resolveInstagramPhotos(post, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
});
