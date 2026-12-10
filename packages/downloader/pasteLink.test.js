import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  expect(screen.queryByRole("region", { name: "Files" })).toBeNull();
});

it("replaces the selected text and preserves the rest of the message", async () => {
  const field = renderWithClipboard(jest.fn().mockResolvedValue("NEW"));
  fireEvent.change(field, { target: { value: "first OLD last" } });
  field.setSelectionRange(6, 9);
  fireEvent.click(screen.getByRole("button", { name: "Paste the link" }));
  await waitFor(() => expect(field.value).toBe("first NEW last"));
  expect(field.selectionStart).toBe(9);
});

it("focuses the field during the tap and accepts a native link while Safari's read is pending", async () => {
  let finishRead;
  const read = jest.fn(() => {
    expect(document.activeElement).toBe(field);
    return new Promise(resolve => { finishRead = resolve; });
  });
  const field = renderWithClipboard(read);
  fireEvent.click(screen.getByRole("button", { name: "Paste the link" }));
  expect(read).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("status").textContent).toMatch(/tap Paste or Allow Paste/);
  const link = "https://www.instagram.com/p/example/";
  fireEvent.paste(field, { clipboardData: {
    types: ["text/uri-list"], getData: format => format === "text/uri-list" ? link : "",
  } });
  expect(field.value).toBe(link);
  await act(async () => { finishRead(link); });
  expect(field.value).toBe(link);
  expect(screen.getByRole("status").textContent).not.toMatch(/tap Paste or Allow Paste/);
});

it("keeps edits made while the paste confirmation is open", async () => {
  let finishRead;
  const field = renderWithClipboard(() => new Promise(resolve => { finishRead = resolve; }));
  fireEvent.click(screen.getByRole("button", { name: "Paste the link" }));
  fireEvent.change(field, { target: { value: "newer text" } });
  await act(async () => { finishRead("stale link"); });
  expect(field.value).toBe("newer text");
});

it("pastes only the new link after the user clears a previous paste", async () => {
  const read = jest.fn().mockResolvedValueOnce("https://v.douyin.com/first/")
    .mockResolvedValueOnce("https://www.instagram.com/p/second/");
  const field = renderWithClipboard(read);
  const button = screen.getByRole("button", { name: "Paste the link" });
  fireEvent.click(button);
  await waitFor(() => expect(field.value).toBe("https://v.douyin.com/first/"));
  fireEvent.input(field, { target: { value: "" } });
  fireEvent.click(button);
  await waitFor(() => expect(field.value).toBe("https://www.instagram.com/p/second/"));
});

it.each([
  ["unavailable", undefined, /paste directly/i],
  ["denied", () => Promise.reject(new Error("denied")), /paste directly/i],
  ["empty", () => Promise.resolve(""), /no text or link/i],
])("keeps the field ready for manual paste when the clipboard is %s", async (_, readText, feedback) => {
  const field = renderWithClipboard(readText);
  fireEvent.change(field, { target: { value: "existing post" } });
  fireEvent.click(screen.getByRole("button", { name: "Paste the link" }));
  await screen.findByText(feedback);
  expect(field.value).toBe("existing post");
  expect(document.activeElement).toBe(field);
});

describe("iPhone's native Paste command", () => {
  const descriptors = ["queryCommandEnabled", "execCommand"]
    .map(name => [name, Object.getOwnPropertyDescriptor(document, name)]);

  beforeEach(() => {
    jest.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone) AppleWebKit/605.1.15");
    document.queryCommandEnabled = jest.fn(command => command === "paste");
  });

  afterEach(() => {
    jest.restoreAllMocks();
    descriptors.forEach(([name, descriptor]) => {
      if (descriptor) Object.defineProperty(document, name, descriptor);
      else delete document[name];
    });
  });

  it("accepts a URL-only native paste into the focused field without requesting clipboard access twice", () => {
    const readText = jest.fn();
    const field = renderWithClipboard(readText);
    const link = "https://www.instagram.com/p/example/";
    document.execCommand = jest.fn(() => {
      expect(document.activeElement).toBe(field);
      fireEvent.paste(field, { clipboardData: { getData(type) {
        if (type === "text/plain") throw new Error("Only the URL representation is available");
        return type === "text/uri-list" ? link : "";
      } } });
      return true;
    });
    fireEvent.click(screen.getByRole("button", { name: "Paste the link" }));
    expect(document.execCommand).toHaveBeenCalledWith("paste");
    expect(readText).not.toHaveBeenCalled();
    expect(field.value).toBe(link);
  });

  it("leaves the field ready for manual paste when the user dismisses the menu", () => {
    const readText = jest.fn();
    const field = renderWithClipboard(readText);
    fireEvent.change(field, { target: { value: "existing text" } });
    document.execCommand = jest.fn(() => false);
    fireEvent.click(screen.getByRole("button", { name: "Paste the link" }));
    expect(readText).not.toHaveBeenCalled();
    expect(field.value).toBe("existing text");
    expect(document.activeElement).toBe(field);
    expect(screen.getByRole("status").textContent).toMatch(/touch and hold/i);
  });
});
