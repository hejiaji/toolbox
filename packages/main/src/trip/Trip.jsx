import React, { useEffect, useRef, useState } from "react";
import { Link, useHistory, useLocation } from "react-router-dom";
import guides from "./guides";
import { Icon, Country, SearchField, Results, byId, country, matches, photo, places } from "./common";
import Reader from "./Reader";
import Atlas from "./Atlas";
import RoadTrips from "./RoadTrips";
import "./trip.css";

const storage = "toolbox.trip.saved";
const tabs = [["", "发现"], ["map", "目的地地图"], ["routes", "自驾路线"], ["prep", "行前准备"]];
const pathFor = tab => "/trip" + (tab ? "/" + tab : "");
const slides = [
    ["sydney", "harbour.jpg", "沿环形码头散步，等一场海港大桥的日落。"],
    ["great-ocean-road", "great-ocean-road_56.jpg", "从墨尔本出发，花三天沿海岸开到十二门徒。"],
    ["milford-sound", "milford-sound_5.jpg", "乘船穿过山间薄雾，近看落入峡湾的瀑布。"],
    ["tekapo", "tekapo_10.jpg", "白天沿湖散步，入夜后抬头寻找南半球的银河。"],
];

function Brand() {
    return <Link to="/trip" className="tr-brand">
        <svg viewBox="0 0 46 40" width="41" height="36" fill="none" aria-hidden="true">
            <circle cx="33" cy="9" r="6" fill="var(--sun)"/>
            <path d="M3 28 17 6l10 15 5-6 11 14M3 28q7-5 17 0t23 1M4 35q7-5 16 0t21 0" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="m11 16 6-10 6 10-6-2-3 4Z" fill="currentColor"/>
        </svg>J旅游</Link>;
}

function Header({ view, onSearch, count, overlay }) {
    const [expanded, setExpanded] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        function scroll() { setScrolled(window.scrollY > 16); }
        scroll();
        window.addEventListener("scroll", scroll, { passive: true });
        return () => window.removeEventListener("scroll", scroll);
    }, []);
    useEffect(() => setExpanded(false), [view]);
    return <header className={"tr-header" + (overlay && !scrolled && !expanded ? " tr-glass" : "")}>
        <div className="tr-wrap tr-head">
            <Brand/>
            <nav className={expanded ? "tr-expanded" : ""} aria-label="旅行指南">
                {tabs.map(([key, label]) => <Link to={pathFor(key)} key={key} aria-current={view === key ? "page" : undefined}
                    onClick={() => setExpanded(false)}>{label}</Link>)}
            </nav>
            <div className="tr-tools">
                <button aria-label="搜索全部攻略" onClick={() => { setExpanded(false); onSearch(); }}><Icon name="search" size={21}/></button>
                <Link className="tr-collection" aria-label="我的收藏" to="/trip/saved"><Icon name="save" size={20}/><span>我的收藏</span>{count > 0 && <small>{count}</small>}</Link>
                <button className="tr-mobile" aria-expanded={expanded} aria-label={expanded ? "关闭菜单" : "打开菜单"} onClick={() => setExpanded(!expanded)}><Icon name={expanded ? "close" : "menu"}/></button>
            </div>
        </div>
    </header>;
}

function Hero({ index, setIndex, open }) {
    const [id, image, line] = slides[index];
    const g = byId[id];
    const touch = useRef(null);
    function move(n) { setIndex((index + n + slides.length) % slides.length); }
    return <section className="tr-hero" aria-label="精选旅行攻略"
        onTouchStart={e => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={e => { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 65) move(dx < 0 ? 1 : -1); }}>
        <img key={image} className={"tr-hero-image tr-" + id} src={photo(image)} alt={g.title}/>
        <div className="tr-wrap tr-hero-content">
            <div className="tr-lead" key={id} aria-live="polite">
                <div className="tr-location"><Icon name="pin" size={17}/>{country[g.country]}<i/>{g.region}</div>
                <h1>{g.title} <em>{g.en}</em></h1>
                <p>{line}</p>
                <button className="tr-cta" onClick={() => open(id)}>阅读攻略 <Icon name="arrow" size={19}/></button>
            </div>
            <div className="tr-slides">
                <span>0{index + 1}</span><div className="tr-progress"><i style={{width: (index + 1) / slides.length * 100 + "%"}}/></div><span>0{slides.length}</span>
                <button aria-label="上一张" onClick={() => move(-1)}><Icon name="left" size={18}/></button>
                <button aria-label="下一张" onClick={() => move(1)}><Icon name="right" size={18}/></button>
            </div>
        </div>
    </section>;
}

function Discover({ actions, selected, setSelected, slide, setSlide }) {
    const list = places.filter(g => !selected || g.country === selected);
    return <>
        <Hero index={slide} setIndex={setSlide} open={actions.open}/>
        <section className="tr-wrap tr-discover">
            <div className="tr-row">
                <h2>热门目的地</h2>
                <Country value={selected} set={setSelected}/>
                <Link className="tr-all" to="/trip/guides">全部攻略 <Icon name="arrow" size={17}/></Link>
            </div>
            <Results list={list.slice(0,8)} actions={actions}/>
            <Link className="tr-more" to="/trip/guides">浏览全部 {guides.length} 篇攻略 <Icon name="arrow" size={17}/></Link>
        </section>
    </>;
}

function Library({ view, actions }) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState("");
    const [category, setCategory] = useState("");
    const saved = view === "saved";
    const prep = view === "prep";
    const source = saved ? actions.saved.map(id => byId[id]) : prep ? guides.filter(g => g.category === "行前准备" || g.id === "australia-car-hire") : guides;
    const list = source.filter(g => matches(g,query) && (!selected || g.country === selected) && (!category || g.category === category));
    return <section className="tr-wrap tr-library">
        <h1>{saved ? "我的收藏" : prep ? "行前准备" : "全部攻略"}</h1>
        <div className="tr-filters"><Country value={selected} set={setSelected}/>
            {!prep && !saved && <select value={category} aria-label="攻略类型" onChange={e => setCategory(e.target.value)}>
                <option value="">全部类型</option>{["目的地", "体验", "自驾", "住宿", "行前准备"].map(c => <option key={c}>{c}</option>)}
            </select>}
            <SearchField query={query} set={setQuery}/>
        </div>
        {saved && !source.length ? <div className="tr-empty">点按攻略上的书签，就能在这里找到它。<Link to="/trip/guides">浏览攻略 →</Link></div> :
            <Results list={list} actions={actions} compact/>}
    </section>;
}

function Search({ actions, close }) {
    const [query, setQuery] = useState("");
    const dialog = useRef(null);
    useEffect(() => {
        const el = dialog.current;
        el.showModal();
        const old = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { el.close(); document.body.style.overflow = old; };
    }, []);
    const list = query.trim() ? guides.filter(g => matches(g,query)) : places.slice(0, 5);
    return <dialog className="tr-search" aria-label="搜索全部攻略" ref={dialog} onCancel={close} onClick={e => { if (e.target === dialog.current) close(); }}>
        <div className="tr-search-body">
            <div className="tr-row"><SearchField autoFocus placeholder="搜索城市、景点、自驾或签证" query={query} set={setQuery}/>
                <button aria-label="关闭搜索" onClick={close}><Icon name="close"/></button></div>
            <p aria-live="polite">{query ? list.length + " 篇相关攻略" : "热门搜索"}</p>
            <Results list={list} actions={actions} compact/>
        </div>
    </dialog>;
}

export default function Trip() {
    const location = useLocation();
    const history = useHistory();
    const [, , view = "", slug] = location.pathname.split("/");
    const guide = view === "read" && byId[slug];
    const [search, setSearch] = useState(false);
    const [selected, setSelected] = useState("AU");
    const [slide, setSlide] = useState(0);
    const [saved, setSaved] = useState(() => {
        try { return JSON.parse(localStorage.getItem(storage) || "[]").filter(id => byId[id]); }
        catch { return []; }
    });
    const previous = useRef(null);
    const mapView = useRef(null);
    useEffect(() => {
        if (view !== "read") mapView.current = null;
        setSearch(false);
        window.scrollTo(0,0);
    }, [location.pathname, view]);
    const actions = {
        saved,
        toggle(id) {
            const next = saved.includes(id) ? saved.filter(s => s !== id) : [id, ...saved];
            setSaved(next);
            try { localStorage.setItem(storage, JSON.stringify(next)); } catch { /* Session-only when storage is disabled. */ }
        },
        open(id) {
            if (!byId[id]) return;
            setSearch(false);
            previous.current = location.pathname + location.search;
            history.push("/trip/read/" + id);
        },
    };
    return <div className={"trip tr-view-" + (view || "discover")} lang="zh-CN">
        <Header view={view} onSearch={() => setSearch(true)} count={saved.length} overlay={!view}/>
        {guide ? <Reader guide={guide} saved={saved.includes(slug)} onSave={() => actions.toggle(slug)}
            onOpen={actions.open} onClose={() => previous.current ? history.goBack() : history.push("/trip")}/> :
            view === "map" ? <Atlas actions={actions} mapView={mapView}/> :
            view === "routes" ? <RoadTrips actions={actions}/> :
            view ? <Library key={view} view={view} actions={actions}/> :
            <Discover actions={actions} selected={selected} setSelected={setSelected} slide={slide} setSlide={setSlide}/>}
        {view !== "map" && !guide && <footer className="tr-foot"><div className="tr-wrap">J旅游<Link to="/">Toolbox ↗</Link></div></footer>}
        {search && <Search actions={actions} close={() => setSearch(false)}/>}
    </div>;
}
