import React from "react";
import guides from "./guides";

export const byId = Object.fromEntries(guides.map(g => [g.id, g]));
export const country = { AU: "澳大利亚", NZ: "新西兰" };
export const photo = name => process.env.PUBLIC_URL + "/trip/photos/" + name;
export const featured = ["great-ocean-road", "queenstown", "great-barrier-reef", "tekapo", "melbourne", "milford-sound", "sydney", "hobbiton", "tasmania", "mount-cook", "uluru", "wanaka"];
export const places = [...featured.map(id => byId[id]), ...guides.filter(g => !featured.includes(g.id) && g.region !== "全国" && g.category !== "住宿")];
export const matches = (g, query) => [g.title, g.en, g.region, country[g.country], g.category, g.summary, g.id, g.country === "AU" ? "澳洲" : "纽西兰"]
    .join(" ").toLowerCase().includes(query.toLowerCase().trim());

const icons = {
    search: <><circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/></>,
    save: <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.6L5 21V4a1 1 0 0 1 1-1Z"/>,
    right: <path d="m9 5 7 7-7 7"/>,
    left: <path d="m15 5-7 7 7 7"/>,
    arrow: <path d="M3 12h17m-7-7 7 7-7 7"/>,
    pin: <><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></>,
    menu: <path d="M3 6h18M3 12h18M3 18h18"/>,
    close: <path d="M5 5l14 14M19 5 5 19"/>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></>,
    plus: <path d="M4 12h16M12 4v16"/>,
    minus: <path d="M4 12h16"/>,
    center: <><circle cx="12" cy="12" r="7"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/></>,
    day: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M7 3v4m10-4v4"/></>,
    road: <><path d="M6 5h9a3.5 3.5 0 0 1 0 7H9a3.5 3.5 0 0 0 0 7h9"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="19" r="2"/></>,
    down: <path d="m5 9 7 7 7-7"/>,
    line: <path d="M3 12h18"/>,
};
export function Icon({ name, size = 20, filled }) {
    return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill={filled ? "currentColor" : "none"}>{icons[name]}</svg>;
}

export function Save({ guide, saved, toggle }) {
    const active = saved.includes(guide.id);
    return <button className="tr-save" aria-pressed={active} aria-label={(active ? "取消收藏" : "收藏") + guide.title}
        onClick={() => toggle(guide.id)}><Icon name="save" size={17} filled={active}/></button>;
}

export function Country({ value, set, all = true }) {
    return <div className="tr-country" role="group" aria-label="选择国家">
        {(all ? ["", "AU", "NZ"] : ["AU", "NZ"]).map(key =>
            <button key={key} aria-pressed={key === value} onClick={() => set(key)}>{country[key] || "全部"}</button>)}
    </div>;
}

export function SearchField({ query, set, placeholder = "搜索目的地或攻略", autoFocus }) {
    return <label className="tr-field"><Icon name="search" size={19}/>
        <input autoFocus={autoFocus} value={query} aria-label={placeholder} placeholder={placeholder} onChange={e => set(e.target.value)} />
        {query && <button aria-label="清空搜索" onClick={() => set("")}><Icon name="close" size={16}/></button>}
    </label>;
}

export function Card({ guide, actions, compact }) {
    return <div className={"tr-card" + (compact ? " tr-compact" : "")}>
        <button className="tr-open" onClick={() => actions.open(guide.id)}>
            <span className="tr-photo"><img src={photo(guide.cover)} alt="" loading="lazy"/></span>
            <span className="tr-info">
                <span className="tr-place-name">{guide.title}</span>
                <span className="tr-en">{guide.en}</span>
                <span className="tr-region"><Icon name="pin" size={14}/>{country[guide.country]}{guide.region !== "全国" && " · " + guide.region}</span>
            </span>
        </button>
        <Save guide={guide} {...actions}/>
    </div>;
}

export function Results({ list, actions, compact, empty }) {
    return list.length ? <div className={compact ? "tr-rows" : "tr-grid"}>{list.map(g =>
        <Card key={g.id} guide={g} compact={compact} actions={actions}/>)}</div>
        : <div className="tr-empty" role="status">{empty || "没有找到相关攻略，换个关键词试试。"}</div>;
}
