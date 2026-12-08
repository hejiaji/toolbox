import React, { useCallback, useEffect, useRef, useState } from "react";
import { extractShareLinks } from "../shareLinks";
import { resolveVideo } from "../providers";
import { copyMp4Url, downloadMp4 } from "../mediaActions";
import "./downloader.css";

const platformNames = { douyin: "Douyin", tiktok: "TikTok" };

function DownloadActions({ post, media }) {
  const [notice, setNotice] = useState("");
  const [manualCopy, setManualCopy] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [fileUrl, setFileUrl] = useState("");
  const download = useRef(null);
  const name = platformNames[post.platform];
  const filename = name + "-" + (post.url.split("?")[0].split("/").filter(Boolean).pop() || "video") + ".mp4";

  useEffect(() => () => download.current?.abort(), []);

  async function copy() {
    setManualCopy("");
    try {
      await copyMp4Url(media.url);
      setNotice("MP4 link copied.");
    } catch {
      setNotice("Select and copy the link below.");
      setManualCopy(media.url);
    }
  }

  async function save() {
    download.current?.abort();
    const controller = new AbortController();
    download.current = controller;
    setFileUrl("");
    setNotice("");
    setDownloading(true);
    try {
      const outcome = await downloadMp4(media.url, filename, {
        signal: controller.signal,
        alternateUrls: media.alternatives,
        onReady: setFileUrl,
      });
      if (controller.signal.aborted) return;
      setNotice(outcome === "started"
        ? "Download requested. If it didn’t start, tap Save file."
        : "Tap Open MP4. On iPhone, use Share → Save to Files. On Android, open the video menu and choose Download.");
    } catch {
      if (!controller.signal.aborted) {
        setNotice("Use Open MP4 to save in your browser. If the link has expired, find the links again.");
      }
    } finally {
      if (!controller.signal.aborted) setDownloading(false);
    }
  }

  return (
    <>
      <div className="dl-actions">
        {fileUrl ? (
          <a className="dl-button dl-primary" href={fileUrl} download={filename}>Save file</a>
        ) : (
          <button className="dl-button dl-primary" type="button" onClick={save} disabled={downloading}>
            {downloading ? "Preparing file…" : "Download MP4"}
          </button>
        )}
        <button className="dl-button" type="button" onClick={copy}>
          Copy MP4 link
        </button>
        <a className="dl-link" href={media.url} target="_blank" rel="noreferrer">Open MP4</a>
      </div>
      <div role="status" className="dl-notice">{notice}</div>
      {manualCopy && (
        <input className="dl-manual" aria-label="Link to copy" readOnly value={manualCopy}
          onFocus={(event) => event.target.select()} />
      )}
    </>
  );
}

function Downloader({ location }) {
  const [text, setText] = useState("");
  const [pasteHint, setPasteHint] = useState("");
  const [readingClipboard, setReadingClipboard] = useState(false);
  const shareInput = useRef(null);
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");
  const batch = useRef(null);
  const lastStart = useRef({ douyin: 0, tiktok: 0 });
  const search = location?.search || "";

  async function pasteLink() {
    const field = shareInput.current;
    setPasteHint("");
    setError("");
    setReadingClipboard(true);
    try {
      const copied = await navigator.clipboard.readText();
      if (!field.isConnected) return;
      field.focus();
      if (!copied.trim()) {
        setPasteHint("Your clipboard has no text. Copy a link or share message and try again.");
        return;
      }
      const { value, selectionStart, selectionEnd } = field;
      const appending = selectionStart === value.length && /\S$/.test(value) && /^\S/.test(copied);
      const insertion = (appending ? "\n" : "") + copied.replace(/\r\n?/g, "\n");
      field.setRangeText(insertion, selectionStart, selectionEnd, "end");
      setText(field.value);
      const cursor = selectionStart + insertion.length;
      field.setSelectionRange(cursor, cursor);
    } catch {
      if (!field.isConnected) return;
      field.focus();
      setPasteHint("Paste directly into the text box. On a phone, touch and hold, then choose Paste.");
    } finally {
      if (field.isConnected) setReadingClipboard(false);
    }
  }

  const findVideos = useCallback(async (links) => {
    batch.current?.abort();
    if (!links.length) {
      setResults([]);
      setError("Paste a Douyin or TikTok post link, or the share text that contains it.");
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
      // Both public APIs limit bursts. Keep their clocks across submissions on this page.
      const delay = lastStart.current[post.platform] + 1100 - Date.now();
      if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
      if (controller.signal.aborted) return;
      lastStart.current[post.platform] = Date.now();
      update(post, { status: "Finding MP4…" });
      try {
        const media = await resolveVideo(post, controller.signal);
        update(post, { status: "ready", media });
      } catch (err) {
        update(post, { status: "error", error: err.message || "The video could not be resolved." });
      }
    }
  }, []);

  useEffect(() => {
    const shared = new URLSearchParams(search).get("post");
    if (shared) {
      setText(shared);
      findVideos(extractShareLinks(shared));
    } else {
      setText("");
      setResults([]);
      setError("");
    }
    return () => batch.current?.abort();
  }, [search, findVideos]);

  return (
    <section className="dl-page" aria-labelledby="dl-title">
      <header>
        <h1 id="dl-title">Video downloader</h1>
        <p>Paste Douyin or TikTok share text to get watermark-free MP4 links.</p>
      </header>
      <form className="dl-form" onSubmit={event => {
        event.preventDefault();
        findVideos(extractShareLinks(text));
      }}>
        <div className="dl-field-header">
          <label htmlFor="dl-share">Share text or post links</label>
          <button type="button" className="dl-button dl-paste" onClick={pasteLink} disabled={readingClipboard}>
            Paste the link
          </button>
        </div>
        <textarea ref={shareInput} id="dl-share" rows="4" value={text} placeholder="Paste one or more shared posts…"
          onChange={event => { setText(event.target.value); setError(""); setPasteHint(""); }} />
        <div className="dl-paste-hint" role="status">{pasteHint}</div>
        <button className="dl-button dl-primary" type="submit">Find MP4 links</button>
        {error && <p className="dl-error" role="alert">{error}</p>}
      </form>
      {results.length > 0 && (
        <section className="dl-results" aria-label="Video results">
          {results.map(({ post, status, media, error: issue }) => (
            <article className="dl-result" key={post.url}>
              <header className="dl-result-header">
                <h2>{platformNames[post.platform]}</h2>
                <a className="dl-link" href={post.url} target="_blank" rel="noreferrer">Original post</a>
              </header>
              {media ? (
                <>
                  {media.title && <p className="dl-caption">{media.title}</p>}
                  <DownloadActions post={post} media={media} />
                </>
              ) : (
                <p role="status" className={issue ? "dl-error" : "dl-pending"}>{issue || status}</p>
              )}
            </article>
          ))}
        </section>
      )}
    </section>
  );
}

export { Downloader };
