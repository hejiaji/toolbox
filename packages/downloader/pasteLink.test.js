import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Downloader } from "./components";

jest.mock("./components/downloader.css", () => ({}));

const clipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");

function renderWithClipboard(readText) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: readText && { readText },
  });
  render(<Downloader />);
  return screen.getByRole("textbox", { name: "Share text or post links" });
}

afterEach(() => {
  if (clipboard) Object.defineProperty(navigator, "clipboard", clipboard);
  else delete navigator.clipboard;
});

it("appends multiline clipboard text as a separate post without submitting", async () => {
  const copied = "看看这个视频\nhttps://v.douyin.com/example/";
  const readText = jest.fn().mockResolvedValue(copied);
  const field = renderWithClipboard(readText);
  fireEvent.change(field, { target: { value: "first link" } });
  field.setSelectionRange(field.value.length, field.value.length);
  fireEvent.click(screen.getByRole("button", { name: "Paste the link" }));
  expect(readText).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(field.value).toBe("first link\n" + copied));
  expect(screen.queryByRole("region", { name: "Video results" })).toBeNull();
});

it("replaces the selected text and preserves the rest of the message", async () => {
  const field = renderWithClipboard(jest.fn().mockResolvedValue("NEW"));
  fireEvent.change(field, { target: { value: "first OLD last" } });
  field.setSelectionRange(6, 9);
  fireEvent.click(screen.getByRole("button", { name: "Paste the link" }));
  await waitFor(() => expect(field.value).toBe("first NEW last"));
  expect(field.selectionStart).toBe(9);
});

it.each([
  ["unavailable", undefined, /paste directly/i],
  ["denied", () => Promise.reject(new Error("denied")), /paste directly/i],
  ["empty", () => Promise.resolve(""), /clipboard has no text/i],
])("keeps the field ready for manual paste when the clipboard is %s", async (_, readText, feedback) => {
  const field = renderWithClipboard(readText);
  fireEvent.change(field, { target: { value: "existing post" } });
  fireEvent.click(screen.getByRole("button", { name: "Paste the link" }));
  await screen.findByText(feedback);
  expect(field.value).toBe("existing post");
  expect(document.activeElement).toBe(field);
});
