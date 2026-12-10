import React, { useCallback, useEffect, useRef, useState } from "react";
import { extractShareLinks } from "../shareLinks";
import { readClipboardText, readPasteEvent } from "../clipboardText";
import { CheckOutlined, FileImageOutlined, FileOutlined, VideoCameraOutlined } from "@ant-design/icons";
import { resolvePost } from "../providers";
import { copyMediaUrl, downloadMedia } from "../mediaActions";
import "./downloader.css";

const platformNames = { douyin: "Douyin", tiktok: "TikTok", instagram: "Instagram" };
const manualPasteHint = "Paste directly into the text box. On iPhone, touch and hold inside it, then tap Paste.";

function canUseApplePasteMenu() {
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return appleMobile && typeof document.execCommand === "function" && document.queryCommandEnabled?.("paste");
}

function postId(url) {
  const post = new URL(url);
  return post.searchParams.get("modal_id") || post.pathname.split("/").filter(Boolean).pop();
}

function DownloadActions({ file }) {
  const { item, post, index } = file;
  const [notice, setNotice] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [savedFile, setSavedFile] = useState(null);
  const download = useRef(null);
  const photo = item.type === "image";
  const kind = photo ? "photo" : "MP4";
  const suffix = photo ? "-photo-" + (item.index || index + 1) : "";
  const extension = item.extension || (photo ? "jpg" : "mp4");
  const filename = platformNames[post.platform] + "-" + postId(post.url) + suffix + "." + extension;

  useEffect(() => () => download.current?.abort(), []);

  async function copy() {
    setManualCopy(false);
    try {
      await copyMediaUrl(item.url);
      setNotice(photo ? "Photo link copied." : "MP4 link copied.");
    } catch {
      setNotice("Select and copy the link below.");
      setManualCopy(true);
    }
  }

  async function save() {
    download.current?.abort();
    const controller = new AbortController();
    download.current = controller;
    setSavedFile(null);
    setNotice("");
    setDownloading(true);
    try {
      const outcome = await downloadMedia(item, filename, {
        signal: controller.signal,
        onReady: (href, name) => setSavedFile({ href, name: name || filename }),
      });
      if (controller.signal.aborted) return;
      if (outcome === "started") {
        setNotice("Download requested. If it didn’t start, tap Save file.");
      } else if (outcome === "not-image") {
        setNotice("This item is a video. Choose a photo from the post.");
      } else {
        setNotice(photo
          ? "Tap Open photo, then touch and hold the image to save it."
          : "Tap Open MP4. On iPhone, use Share → Save to Files. On Android, open the video menu and choose Download.");
      }
    } catch {
      if (!controller.signal.aborted) {
        setNotice("Open the file to save it in your browser, or find the media again for a fresh link.");
      }
    } finally {
      if (!controller.signal.aborted) setDownloading(false);
    }
  }

  return (
    <>
      <div className="dl-actions">
        {savedFile ? (
          <a className="dl-action" href={savedFile.href} download={savedFile.name}>Save file</a>
        ) : (
          <button className="dl-action" type="button" onClick={save} disabled={downloading}>
            {downloading ? "Preparing file…" : "Download " + kind}
          </button>
        )}
        <button className="dl-action" type="button" onClick={copy}>Copy {kind} link</button>
        <div className="dl-source-links">
          <a href={item.url} target="_blank" rel="noreferrer">Open {kind}</a>
          <a href={post.url} target="_blank" rel="noreferrer">Original post</a>
        </div>
      </div>
      <div role="status" className="dl-notice">{notice}</div>
      {manualCopy && (
        <input className="dl-manual" aria-label="Link to copy" readOnly value={item.url}
          onFocus={event => event.target.select()} />
      )}
    </>
  );
}

function FileList({ results, selectedId, onSelect, onMore }) {
  const files = results.flatMap(result => {
    const { post, media } = result;
    if (!media) return [{ ...result, key: post.url }];
    const items = media.items.map((item, index) => ({
      post, item, index,
      key: post.url + "#" + index,
      title: item.label || media.title || postId(post.url),
      source: item.label ? media.title || postId(post.url) : "",
    }));
    if (media.nextPage || media.notice || !items.length) {
      items.push({ post, key: post.url + "#more", continuation: result });
    }
    return items;
  });
  const ready = files.filter(file => file.item);
  const selected = ready.find(file => file.key === selectedId) || ready[0];

  return (
    <section className="dl-results" aria-labelledby="dl-files-heading">
      <h2 id="dl-files-heading">Files</h2>
      <ul className="dl-group dl-list">
        {files.map(file => {
          const platform = platformNames[file.post.platform];
          if (file.continuation) {
            const result = file.continuation;
            const { nextPage, items, notice } = result.media;
            const hint = notice || (!items.length ? (nextPage ? "No photos on this page." : "No photos found in this post.") : "");
            return (
              <li className="dl-continuation" key={file.key}>
                <div className="dl-row-text">
                  <a className="dl-carousel-source" href={file.post.url} target="_blank" rel="noreferrer">
                    {platform} · {postId(file.post.url)}
                  </a>
                  {hint && <span className="dl-detail">{hint}</span>}
                  {result.moreError && <span className="dl-error" role="alert">{result.moreError}</span>}
                </div>
                {nextPage && (
                  <button type="button" className="dl-more" disabled={result.loadingMore} onClick={() => onMore(result)}>
                    {result.loadingMore ? "Finding photos…" : "Load more photos"}
                  </button>
                )}
              </li>
            );
          }
          if (!file.item) {
            return (
              <li className="dl-status-row" key={file.key}>
                <FileOutlined className="dl-icon" aria-hidden="true" />
                <div className="dl-row-text">
                  <span className="dl-row-title">{platform} · {postId(file.post.url)}</span>
                  <span role="status" className={file.error ? "dl-error" : "dl-detail"}>{file.error || file.status}</span>
                </div>
                {file.error && <a className="dl-original" href={file.post.url} target="_blank" rel="noreferrer">Original post</a>}
              </li>
            );
          }
          const photo = file.item.type === "image";
          const Icon = photo ? FileImageOutlined : VideoCameraOutlined;
          const active = selected.key === file.key;
          return (
            <li key={file.key}>
              <button className="dl-file-row" type="button" aria-pressed={active} onClick={() => onSelect(file.key)}>
                <Icon className="dl-icon" aria-hidden="true" />
                <span className="dl-row-text">
                  <span className="dl-row-title">{file.title}</span>
                  <span className="dl-detail">{platform} · {file.source || (photo ? "Photo" : "MP4 video")}</span>
                </span>
                {active && <CheckOutlined className="dl-check" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
      {ready.map(file => (
        <div key={file.key} hidden={file.key !== selected.key}>
          <DownloadActions file={file} />
        </div>
      ))}
    </section>
  );
}

function Downloader({ location }) {
  const [text, setText] = useState("");
  const [pasteHint, setPasteHint] = useState("");
  const shareInput = useRef(null);
  const pasteAttempt = useRef(null);
  const [results, setResults] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState("");
  const batch = useRef(null);
  const lastStart = useRef({ douyin: 0, tiktok: 0, instagram: 0 });
  const search = location?.search || "";

  function insertPaste(field, copied, event, plain) {
    const { value, selectionStart, selectionEnd } = field;
    const appending = selectionStart === value.length && /\S$/.test(value) && /^\S/.test(copied);
    // Let the browser handle ordinary native paste so it stays in the undo history.
    if (event && !appending && copied === plain) return;
    if (event) event.preventDefault();
    const insertion = (appending ? "\n" : "") + copied.replace(/\r\n?/g, "\n");
    // Use the textarea value setter so React also observes a later native edit back to empty.
    field.value = value.slice(0, selectionStart) + insertion + value.slice(selectionEnd);
    setText(field.value);
    const cursor = selectionStart + insertion.length;
    field.setSelectionRange(cursor, cursor);
  }

  async function pasteLink() {
    const field = shareInput.current;
    const attempt = Symbol();
    pasteAttempt.current = attempt;
    // Give Safari an editable target while this tap still has user activation.
    field.focus();
    setError("");
    setPasteHint("If asked, tap Paste or Allow Paste. You can also paste directly into the text box.");
    try {
      if (canUseApplePasteMenu()) {
        // WebKit presents its own Paste command and inserts into the focused editor.
        document.execCommand("paste");
        if (attempt === pasteAttempt.current) setPasteHint(manualPasteHint);
        return;
      }
      const copied = await readClipboardText();
      if (attempt !== pasteAttempt.current) return;
      if (copied.trim()) {
        insertPaste(field, copied);
        setPasteHint("Pasted.");
      } else {
        setPasteHint("No text or link came through. Paste directly into the text box or copy the link again.");
      }
    } catch {
      if (attempt === pasteAttempt.current) {
        setPasteHint(manualPasteHint);
      }
    }
  }

  function pasteFromMenu(event) {
    // Safari can deliver a native paste while the button's clipboard read is pending.
    pasteAttempt.current = null;
    setError("");
    const { text: copied, plain } = readPasteEvent(event.clipboardData);
    setPasteHint(copied ? "" : manualPasteHint);
    if (copied) insertPaste(event.currentTarget, copied, event, plain);
  }

  const resolvePage = useCallback(async (post, signal, page) => {
    // Reserve a slot before waiting so batch and carousel requests share a per-provider pace.
    const now = Date.now();
    const start = Math.max(now, lastStart.current[post.platform] + 1100);
    lastStart.current[post.platform] = start;
    if (start > now) await new Promise(resolve => setTimeout(resolve, start - now));
    if (signal.aborted) throw new DOMException("Request cancelled.", "AbortError");
    return resolvePost(post, signal, page);
  }, []);

  const findMedia = useCallback(async (links) => {
    batch.current?.abort();
    setSelectedId(null);
    if (!links.length) {
      setResults([]);
      setError("Paste a Douyin, TikTok, or Instagram post link, or the share text that contains it.");
      return;
    }

    const controller = new AbortController();
    batch.current = controller;
    setError("");
    setResults(links.map(post => ({ post, status: "Queued" })));
    function update(post, patch) {
      if (!controller.signal.aborted) {
        setResults(rows => rows.map(row => row.post.url === post.url ? { ...row, ...patch } : row));
      }
    }

    for (const post of links) {
      if (controller.signal.aborted) return;
      update(post, { status: "Finding media…" });
      try {
        const media = await resolvePage(post, controller.signal);
        update(post, { status: "ready", media });
      } catch (err) {
        update(post, { status: "error", error: err.message || "The post could not be resolved." });
      }
    }
  }, [resolvePage]);

  async function loadMore(result) {
    const { post, media } = result;
    const signal = batch.current?.signal;
    if (!signal || signal.aborted || result.loadingMore || !media.nextPage) return;

    function update(patch) {
      if (!signal.aborted) setResults(rows => rows.map(row => row.post.url === post.url ? { ...row, ...patch } : row));
    }
    update({ loadingMore: true, moreError: "" });
    try {
      const page = await resolvePage(post, signal, media.nextPage);
      const seen = new Set(media.items.map(item => item.index || item.url));
      const added = page.items.filter(item => !seen.has(item.index || item.url));
      update({ loadingMore: false, media: { ...page, title: media.title || page.title, items: [...media.items, ...added] } });
    } catch (err) {
      update({ loadingMore: false, moreError: err.message || "Could not load more photos. Try again." });
    }
  }

  useEffect(() => {
    const shared = new URLSearchParams(search).get("post");
    if (shared) {
      setText(shared);
      findMedia(extractShareLinks(shared));
    } else {
      setText("");
      setResults([]);
      setError("");
    }
    return () => {
      pasteAttempt.current = null;
      batch.current?.abort();
    };
  }, [search, findMedia]);

  return (
    <section className="dl-page" aria-labelledby="dl-title">
      <header className="dl-page-heading">
        <h1 id="dl-title">Media downloader</h1>
        <p>Download watermark-free Douyin and TikTok videos, or photos from public Instagram posts.</p>
      </header>
      <form onSubmit={event => {
        event.preventDefault();
        findMedia(extractShareLinks(text));
      }}>
        <div className="dl-group dl-composer">
          <textarea ref={shareInput} id="dl-share" rows="3" aria-label="Share text or post links" aria-describedby="dl-paste-hint"
            value={text} placeholder="Paste share text or post links…"
            onPaste={pasteFromMenu}
            onChange={event => { pasteAttempt.current = null; setText(event.target.value); setError(""); setPasteHint(""); }} />
          <div className="dl-toolbar">
            <button type="button" onClick={pasteLink}>Paste the link</button>
            <button type="submit">Find media</button>
          </div>
        </div>
        <div id="dl-paste-hint" className="dl-notice" role="status">{pasteHint}</div>
        {error && <p className="dl-error" role="alert">{error}</p>}
      </form>
      {results.length > 0 && <FileList results={results} selectedId={selectedId} onSelect={setSelectedId} onMore={loadMore} />}
    </section>
  );
}

export { Downloader };
