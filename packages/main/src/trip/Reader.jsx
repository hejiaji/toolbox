import React, { useEffect, useRef, useState } from "react";
import guides from "./guides";
import "./reader.css";

const base = `${process.env.PUBLIC_URL}/trip`;
const guideIds = new Map(guides.map(({ url, id }) => [url, id]));
const number = (index) => String(index + 1).padStart(2, "0");

function ArticleLink({ link, onOpen }) {
    const { href, text } = link;
    const id = guideIds.get(href.replace(/^https?:\/\/(?:www\.)?aoxintong\.com\//, "https://aoxintong.com/"));
    if (!id) return <a href={href} target="_blank" rel="noopener noreferrer">{text}</a>;

    function follow(event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen(id);
    }
    return <a href={href} onClick={follow}>{text}</a>;
}

function InlineText({ block, onOpen }) {
    if (block.type === "link") return <ArticleLink link={block} onOpen={onOpen} />;
    if (!block.links) return block.text;

    // The source stores link labels in reading order. The same label may occur more than once.
    const parts = [];
    let cursor = 0;
    block.links.forEach((link, index) => {
        const start = block.text.indexOf(link.text, cursor);
        if (start < 0) return;
        parts.push(block.text.slice(cursor, start), <ArticleLink key={index} link={link} onOpen={onOpen} />);
        cursor = start + link.text.length;
    });
    parts.push(block.text.slice(cursor));
    return parts;
}

function Photo({ image, onZoom, children }) {
    const [failed, setFailed] = useState(false);
    const src = /^https?:\/\//.test(image.src) ? image.src : `${base}/${image.src}`;
    return (
        <figure>
            {failed ? (
                <a href={src} target="_blank" rel="noopener noreferrer">查看原图 · {image.alt}</a>
            ) : (
                <button type="button" className="reader-photo" onClick={() => onZoom({ src, alt: image.alt })}
                    aria-label={`放大图片 · ${image.alt}`}>
                    <img src={src} alt={image.alt} loading="lazy" decoding="async"
                        width={image.width} height={image.height} onError={() => setFailed(true)} />
                </button>
            )}
            {(children || image.href) && <figcaption>
                {children}
                {image.href && <a className="reader-related" href={image.href} target="_blank" rel="noopener noreferrer">
                    {/youtube\.com|youtu\.be|bilibili\.com/.test(image.href) ? "观看视频 ↗" : "查看相关页面 ↗"}
                </a>}
            </figcaption>}
        </figure>
    );
}

function Lightbox({ photo, onClose }) {
    const dialog = useRef(null);
    const [zoomed, setZoomed] = useState(false);
    useEffect(() => {
        const element = dialog.current;
        element.showModal();
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            element.close();
            document.body.style.overflow = overflow;
        };
    }, []);

    return (
        <dialog className="reader-lightbox" aria-label={photo.alt} ref={dialog} onCancel={onClose}
            onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
            <button type="button" className="reader-close" onClick={onClose} aria-label="关闭大图">×</button>
            <button type="button" className="reader-enlarge" aria-label={zoomed ? "缩小图片" : "放大查看细节"}
                aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>
                <img src={photo.src} alt={photo.alt} />
            </button>
        </dialog>
    );
}

function Chapters({ sections, targets }) {
    const [active, setActive] = useState(0);
    const nav = useRef(null);
    useEffect(() => {
        function update() {
            const offset = parseFloat(getComputedStyle(nav.current).getPropertyValue("--chapter-offset"));
            let index = 0;
            targets.current.forEach((heading, i) => {
                if (heading && heading.getBoundingClientRect().top <= offset + 10) index = i;
            });
            setActive(index);
        }
        update();
        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        return () => {
            window.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
        };
    }, [targets]);

    function go(index) {
        const heading = targets.current[index];
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ block: "start" });
        setActive(index);
    }

    return (
        <nav className="reader-chapters" aria-label="章节目录" ref={nav}>
            <strong>文章目录</strong>
            <ol>
                {sections.map((section, i) => (
                    <li key={i}>
                        <button type="button" aria-current={active === i ? "location" : undefined}
                            aria-controls={`trip-chapter-${i}`} onClick={() => go(i)}>
                            <span>{number(i)}</span>{section.title}
                        </button>
                    </li>
                ))}
            </ol>
            <select aria-label="跳转至章节" value={active} onChange={(event) => go(Number(event.target.value))}>
                {sections.map((section, i) => <option value={i} key={i}>{number(i)}　{section.title}</option>)}
            </select>
            <button type="button" className="reader-up" onClick={() => window.scrollTo(0, 0)}>↑ 顶部</button>
        </nav>
    );
}

const isCaption = (block) => block && !block.heading && /photo(?:s|graph)?\s*(by|:|：)|^图(?:片|源|片来源)?[:：]|^摄影[:：]/i.test(block.text);

function SectionBody({ blocks, onOpen, onZoom }) {
    return blocks.map((block, i) => {
        if (block.type === "image") {
            const next = blocks[i + 1];
            return (
                <Photo key={i} image={block} onZoom={onZoom}>
                    {isCaption(next) && <InlineText block={next} onOpen={onOpen} />}
                </Photo>
            );
        }
        if (i && blocks[i - 1].type === "image" && isCaption(block)) return null;
        const Tag = block.heading || /^Q[：:.]/i.test(block.text) ? "h3" : "p";
        return <Tag key={i}><InlineText block={block} onOpen={onOpen} /></Tag>;
    });
}

function Article({ guide, saved, onSave, onClose, onOpen }) {
    const [article, setArticle] = useState(null);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [photo, setPhoto] = useState(null);
    const targets = useRef([]);
    const cover = guide.cover && guide.category !== "行前准备" && guide.category !== "住宿";
    const source = <a href={guide.url} target="_blank" rel="noopener noreferrer">澳新通原文 ↗</a>;

    useEffect(() => {
        window.scrollTo(0, 0);
        const controller = new AbortController();
        setFailed(false);
        fetch(`${base}/articles/${guide.id}.json`, { signal: controller.signal })
            .then((response) => {
                if (!response.ok) throw new Error(response.status);
                return response.json();
            })
            .then((data) => {
                if (!data.sections || !data.sections.length) throw new Error("Empty article");
                if (!controller.signal.aborted) setArticle(data);
            })
            .catch(() => { if (!controller.signal.aborted) setFailed(true); });
        return () => controller.abort();
    }, [guide.id, attempt]);

    return (
        <article className="trip-reader" lang="zh-CN">
            <div className="reader-toolbar">
                <button type="button" onClick={onClose} className="reader-back">
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7 7-7-7 7-7" /></svg>
                    返回攻略
                </button>
                <span>{guide.country === "AU" ? "澳大利亚" : "新西兰"}　/　{guide.category}</span>
                <button type="button" className="reader-save" aria-pressed={saved} onClick={onSave}>
                    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.4L5 21V4a1 1 0 0 1 1-1Z" />
                    </svg>
                    {saved ? "已收藏" : "收藏"}
                </button>
            </div>
            <header className="reader-intro">
                <div>
                    <span className="reader-place">{guide.en}</span>
                    <h1>{article ? article.title : guide.title}</h1>
                    <p>{guide.summary}</p>
                    <div className="reader-meta">
                        {source}
                        {article && article.updated && <time dateTime={article.updated}>更新于 {article.updated}</time>}
                    </div>
                </div>
                {cover && <img src={`${base}/photos/${guide.cover}`} alt={guide.title} />}
            </header>
            {failed && <p className="reader-status" role="alert">
                攻略加载失败。<button type="button" onClick={() => setAttempt(attempt + 1)}>重新加载</button> 或前往{source}
            </p>}
            {!article && !failed && <p className="reader-status" role="status">正在加载攻略…</p>}
            {article && (
                <div className="reader-layout">
                    <Chapters sections={article.sections} targets={targets} />
                    <div className="reader-body">
                        <p className="reader-notice">签证要求、开放时间和价格可能有变，出行前请以官方最新信息为准。</p>
                        {article.sections.map((section, i) => (
                            <section key={i}>
                                <h2 id={`trip-chapter-${i}`} tabIndex={-1} ref={(node) => { targets.current[i] = node; }}>
                                    <span>{number(i)}</span>{section.title}
                                </h2>
                                <SectionBody blocks={section.blocks} onOpen={onOpen} onZoom={setPhoto} />
                            </section>
                        ))}
                        <footer>图文来源于{source}，图片署名见相应图注。
                            <button type="button" onClick={onClose}>返回攻略 →</button>
                        </footer>
                    </div>
                </div>
            )}
            {photo && <Lightbox photo={photo} onClose={() => setPhoto(null)} />}
        </article>
    );
}

export default function Reader(props) {
    return <Article key={props.guide.id} {...props} />;
}
