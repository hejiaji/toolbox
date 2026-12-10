import { readPasteEvent, readClipboardText } from "./clipboardText";

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
const douyin = "https://v.douyin.com/example/";
const instagram = "https://www.instagram.com/p/example/";
const richLink = `<a href="${instagram}">View photos</a>`;

function setClipboard(value) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value });
}

function item(formats) {
  return {
    types: Object.keys(formats),
    getType: async type => {
      if (formats[type] instanceof Error) throw formats[type];
      return { text: async () => formats[type] };
    },
  };
}

afterEach(() => {
  if (originalClipboard) Object.defineProperty(navigator, "clipboard", originalClipboard);
  else delete navigator.clipboard;
});

it("pastes a URL-only clipboard and preserves the order of multiple items", async () => {
  const read = jest.fn().mockResolvedValue([
    item({ "text/uri-list": "# From Photos\r\n" + instagram }),
    item({ "text/plain": douyin }),
  ]);
  const readText = jest.fn();
  setClipboard({ read, readText });
  expect(await readClipboardText()).toBe(instagram + "\n" + douyin);
  expect(read).toHaveBeenCalledTimes(1);
  expect(readText).not.toHaveBeenCalled();
});

it("keeps the complete plain share message when other representations have the same link", async () => {
  const plain = "  复制打开抖音\n看看这个视频：" + douyin + "  ";
  setClipboard({ read: async () => [
    item({ "text/plain": plain, "text/html": `<a href="${douyin}">Video</a>`, "text/uri-list": douyin }),
  ] });
  expect(await readClipboardText()).toBe(plain);
});

it("uses rich links over a copied title and recovers when an individual representation fails", async () => {
  setClipboard({ read: async () => [
    item({ "text/plain": "Watch video", "text/uri-list": douyin, "text/html": `<a href="${douyin}">Watch</a>` }),
    item({ "text/plain": new Error("Unreadable"), "text/html": richLink }),
  ] });
  expect(await readClipboardText()).toBe(douyin + "\n" + instagram);
});

it("handles native rich paste, excludes non-web targets, and ignores unavailable formats", () => {
  const formats = {
    "text/plain": "View the post",
    "text/html": '<a href="javascript:alert(1)">a</a><a href="/relative">b</a>' + richLink,
  };
  const transfer = { getData: type => {
    if (type === "text/uri-list") throw new Error("Unavailable");
    return formats[type];
  } };
  expect(readPasteEvent(transfer)).toEqual({ text: instagram, plain: "View the post" });
  expect(readPasteEvent({ getData: type => type === "text/uri-list" ? instagram : "" }))
    .toEqual({ text: instagram, plain: "" });
  expect(readPasteEvent(null)).toEqual({ text: "", plain: "" });
});

it("uses the plain-text API on readText-only browsers and propagates a refused read without prompting again", async () => {
  const readText = jest.fn().mockResolvedValue("pasted message");
  setClipboard({ readText });
  expect(await readClipboardText()).toBe("pasted message");
  const denied = new DOMException("Clipboard access denied", "NotAllowedError");
  setClipboard({ readText, read: jest.fn().mockRejectedValue(denied) });
  await expect(readClipboardText()).rejects.toBe(denied);
  expect(readText).toHaveBeenCalledTimes(1);
});

it("distinguishes a non-text clipboard from an unreadable clipboard", async () => {
  setClipboard({ read: async () => [item({ "image/png": "image bytes" })] });
  expect(await readClipboardText()).toBe("");
  setClipboard({ read: async () => [item({ "text/html": new Error("Contents changed") })] });
  await expect(readClipboardText()).rejects.toThrow("Contents changed");
  setClipboard(undefined);
  await expect(readClipboardText()).rejects.toThrow(/unavailable/);
});
