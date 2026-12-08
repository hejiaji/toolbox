import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Downloader } from "./components";
import { resolvePost } from "./providers";
import { copyMediaUrl, downloadMedia } from "./mediaActions";

jest.mock("./components/downloader.css", () => ({}));
jest.mock("./providers", () => ({ resolvePost: jest.fn() }));
jest.mock("./mediaActions", () => ({ copyMediaUrl: jest.fn(), downloadMedia: jest.fn() }));

it("copies and downloads the selected Instagram photo in a mixed batch", async () => {
  const photo = index => ({ type: "image", url: "https://cdn.example/" + index + ".jpg", index, label: "Photo " + index });
  resolvePost.mockImplementation(async post => post.platform === "instagram"
    ? { title: "Album", items: [photo(1), photo(2)] }
    : { title: "Sample video", items: [{ type: "video", url: "https://cdn.example/video.mp4" }] });
  downloadMedia.mockResolvedValue("open");
  render(<Downloader />);
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "https://instagram.com/p/example/ https://tiktok.com/@user/video/123" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Find media" }));
  const second = await screen.findByRole("button", { name: /Photo 2/ });
  fireEvent.click(second);
  expect(second.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "Copy photo link" }));
  await waitFor(() => expect(copyMediaUrl).toHaveBeenCalledWith(photo(2).url));
  fireEvent.click(screen.getByRole("button", { name: "Download photo" }));
  await waitFor(() => expect(downloadMedia).toHaveBeenCalledWith(
    photo(2), "Instagram-example-photo-2.jpg", expect.any(Object)));
  fireEvent.click(screen.getByRole("button", { name: /Sample video/ }));
  expect(screen.getByRole("link", { name: "Open MP4" }).getAttribute("href")).toBe("https://cdn.example/video.mp4");
});

it("lets a mixed carousel load later photos when its first page contains only videos", async () => {
  const nextPage = { index: 3, previous: "first-page" };
  resolvePost
    .mockResolvedValueOnce({ title: "Example", items: [], nextPage })
    .mockResolvedValueOnce({ title: "Example", items: [
      { type: "image", index: 3, label: "Photo 3", url: "https://cdn.example/3.jpg" },
    ] });
  render(<Downloader />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "https://instagram.com/p/example/" } });
  fireEvent.click(screen.getByRole("button", { name: "Find media" }));
  fireEvent.click(await screen.findByRole("button", { name: "Load more photos" }));
  await screen.findByRole("button", { name: /Photo 3/ }, { timeout: 4000 });
  expect(screen.queryByRole("button", { name: "Load more photos" })).toBeNull();
  expect(screen.getByRole("link", { name: "Open photo" }).getAttribute("href")).toBe("https://cdn.example/3.jpg");
});
