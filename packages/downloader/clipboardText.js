const TEXT_TYPES = ["text/plain", "text/uri-list", "text/html"];
const HAS_LINK = /(?:https?:\/\/|\b(?:[\w-]+\.)+[a-z]{2,}\/)/i;

function chooseText(formats) {
  const plain = formats["text/plain"] || "";
  if (HAS_LINK.test(plain)) return plain;

  const links = new Set();
  function addLink(value) {
    const trimmed = value.trim();
    if (!/^https?:\/\//i.test(trimmed) || /\s/.test(trimmed)) return;
    try {
      links.add(new URL(trimmed).href);
    } catch {
      // Ignore malformed URI-list lines and non-web anchor targets.
    }
  }
  const uris = formats["text/uri-list"];
  if (uris) uris.split(/\r\n?|\n/).forEach(addLink);

  const html = formats["text/html"];
  if (html) {
    // Template contents stay inert, including image resources and scripts.
    const template = document.createElement("template");
    template.innerHTML = html;
    template.content.querySelectorAll("a[href]").forEach(link => addLink(link.getAttribute("href")));
  }
  if (links.size) return [...links].join("\n");
  return plain.trim() ? plain : "";
}

export function readPasteEvent(dataTransfer) {
  const formats = {};
  for (const type of TEXT_TYPES) {
    try {
      formats[type] = dataTransfer?.getData(type);
    } catch {
      // Some embedded browsers expose only a subset of their advertised types.
    }
  }
  return { text: chooseText(formats), plain: formats["text/plain"] || "" };
}

export async function readClipboardText() {
  const clipboard = navigator.clipboard;
  if (!clipboard?.read) {
    if (clipboard?.readText) return clipboard.readText();
    throw new Error("Clipboard reading is unavailable.");
  }

  // Request access once, during the tap. Safari may ask the user to confirm.
  const items = await clipboard.read();
  const texts = new Set();
  let readError;
  for (const item of items) {
    const formats = {};
    for (const type of TEXT_TYPES) {
      if (!item.types.includes(type)) continue;
      try {
        const blob = await item.getType(type);
        // Early iOS ClipboardItem implementations predate Blob.text().
        formats[type] = await (blob.text ? blob.text() : new Response(blob).text());
        if (type === "text/plain" && HAS_LINK.test(formats[type])) break;
      } catch (error) {
        readError = error;
      }
    }
    const text = chooseText(formats);
    if (text) texts.add(text);
  }
  if (!texts.size && readError) throw readError;
  return [...texts].join("\n");
}
