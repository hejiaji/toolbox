import React, { useRef, useState } from "react";
import { useLocation, useHistory } from "react-router-dom";
import { Slider } from "antd";
import { Country, Icon, byId, photo, country } from "./common";
import trips from "./itineraries";
import "./roads.css";

const duration = t => t.days.length === 1 ? "一日游" : t.days.length + " 天 " + (t.days.length - 1) + " 晚";
const unique = values => [...new Set(values)];
const countryOf = t => byId[t.guideId].country;
const regions = {
    NSW: "新南威尔士州", VIC: "维多利亚州", QLD: "昆士兰州", TAS: "塔斯马尼亚州",
    SA: "南澳大利亚州", WA: "西澳大利亚州", NT: "北领地", ACT: "首都领地",
    NI: "北岛", SI: "南岛",
};
const visits = (trip, code) => trip.states ? trip.states.includes(code) : byId[trip.guideId].region === regions[code];

function Stamp() {
    return <svg className="road-stamp" viewBox="0 0 110 110" aria-hidden="true">
        <defs><path id="stamp-ring" d="M55,55m-39,0a39,39 0 1,1 78,0a39,39 0 1,1 -78,0"/></defs>
        <circle cx="55" cy="55" r="53" fill="var(--accent)"/>
        <circle cx="55" cy="55" r="49" stroke="currentColor" fill="none" strokeWidth="1.2"/>
        <text fill="currentColor" fontSize="9.2" fontFamily="Georgia" fontWeight="bold" letterSpacing="1.9"><textPath href="#stamp-ring" textLength="244">ROAD TRIP　✦　J旅游　✦　ROAD TRIP　✦　</textPath></text>
        <g stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="55" cy="55" r="33" strokeWidth="1"/>
            <path d="m27 57 15-18 12 14 9-10 19 19M30 64Q44 59 55 62C67 65 43 66 49 70S64 74 61 83M34 69h6m28-1h9"/>
            <circle cx="56" cy="35" r="4" fill="currentColor" stroke="none"/>
        </g>
    </svg>;
}

function Journal({ current, actions }) {
    const [expanded, setExpanded] = useState(current.days.length === 1 ? 0 : null);
    const list = useRef();
    const guide = byId[current.guideId];
    const saved = actions.saved.includes(guide.id);
    return <>
        <section className="road-feature">
            <div className="road-intro">
                <div className="road-meta"><Icon name="pin" size={16}/> {country[guide.country]} · {current.departure}出发<span/><Icon name="day" size={16}/> {duration(current)}</div>
                <h1 className={current.name.length > 7 ? "road-long" : ""}>{current.name}<em>{current.en}</em></h1>
                <p>{current.intro}</p>
                <div className="road-actions">
                    <button className="tr-cta" onClick={() => actions.open(guide.id)}>查看完整攻略 <Icon name="arrow" size={18}/></button>
                    <button className="road-bookmark" aria-pressed={saved} onClick={() => actions.toggle(guide.id)}><Icon name="save" filled={saved} size={19}/>{saved ? "已收藏" : "收藏路线"}</button>
                </div>
            </div>
            <div className="road-cover"><img src={photo(current.cover)} alt={current.name}/><Stamp/></div>
        </section>
        <div className="road-heading"><h2>每日行程</h2><span>Itinerary</span>
            {current.days.length > 3 && <div>{[-1,1].map(n => <button key={n} aria-label={n === 1 ? "后一天" : "前一天"}
                onClick={() => list.current.scrollBy({left: n*(list.current.firstChild.offsetWidth + 24),behavior:"smooth"})}><Icon name={n===1 ? "right" : "left"} size={17}/></button>)}</div>}
        </div>
        <div className={"road-days" + (current.days.length === 1 ? " road-single" : "")} ref={list}>
            {current.days.map(([name,image,copy],i) => <button key={i} className="road-day" aria-expanded={expanded === i} onClick={() => setExpanded(expanded === i ? null : i)}>
                <span className="road-number">DAY {String(i + 1).padStart(2, "0")}</span>
                <span className="road-leg"><img alt="" src={photo(image)}/><strong>{name}</strong><Icon name={expanded === i ? "minus" : "plus"} size={16}/></span>
                {expanded === i && <span className="road-copy">{copy}</span>}
            </button>)}
        </div>
    </>;
}

function Filter({ label, icon, value, set, children }) {
    return <label className="road-filter">
        <Icon name={icon} size={17}/>
        <select aria-label={label} value={value} onChange={e => set(e.target.value)}>
            <option value="">{label}</option>
            {children}
        </select>
        <Icon name="down" size={15}/>
    </label>;
}

// A single number in a saved link still means an exact duration.
function dayRange(value, min, max) {
    const match = /^([1-9]\d*)(?:-([1-9]\d*))?$/.exec(value);
    if (!match) return [min, max];
    const from = Math.max(min, Number(match[1]));
    const to = Math.min(max, Number(match[2] || match[1]));
    return from <= to ? [from, to] : [min, max];
}

function dayParam([from, to], min, max) {
    if (from === min && to === max) return "";
    return from === to ? String(from) : from + "-" + to;
}

function DayFilter({ min, max, range, set }) {
    const [from, to] = range;
    const active = from !== min || to !== max;
    const text = (from === to ? from : from + "–" + to) + " 天";
    return <div className="road-range" role="group" aria-label="行程天数">
        <span><Icon name="day" size={17}/>行程天数</span>
        {min < max && <Slider range min={min} max={max} value={range} onChange={set}
            ariaLabelGroupForHandles={["最少天数", "最多天数"]} tipFormatter={n => n + " 天"}/>}
        {active ? <button aria-label="清除行程天数" onClick={() => set([min, max])}>
            {text}<Icon name="close" size={13}/>
        </button> : <span>{text}</span>}
    </div>;
}

export default function RoadTrips({ actions }) {
    const location = useLocation();
    const history = useHistory();
    const params = new URLSearchParams(location.search);
    // Older links can specify a route or departure city without a country.
    const linkedTrip = trips.find(t => t.id === params.get("route") || t.departure === params.get("city"));
    const requested = params.get("country") ?? (linkedTrip ? countryOf(linkedTrip) : "AU");
    const selected = ["AU", "NZ"].includes(requested) ? requested : "";
    const countryTrips = trips.filter(t => !selected || countryOf(t) === selected);
    const regionCodes = Object.keys(regions).filter(code => countryTrips.some(t => visits(t, code)));
    const state = regionCodes.find(code => code === params.get("state")) || "";
    const pool = state ? countryTrips.filter(t => visits(t, state)) : countryTrips;
    const lengths = pool.map(t => t.days.length);
    const min = Math.min(...lengths), max = Math.max(...lengths);
    const cities = unique(pool.map(t => t.departure)).sort((a,b) => a.localeCompare(b, "zh-CN"));
    const range = dayRange(params.get("days"), min, max);
    const [from, to] = range;
    const inRange = t => from <= t.days.length && t.days.length <= to;
    const days = dayParam(range, min, max);
    const city = cities.find(c => c === params.get("city")) || "";
    const results = pool.filter(t => inRange(t) && (!city || t.departure === city));
    const current = results.find(t => t.id === params.get("route")) || results[0];
    const filtered = (params.has("country") && selected) || state || days || city;
    const directory = params.get("view") === "list" || !current || (filtered && !params.has("route"));

    function change(next, push = false) {
        const query = new URLSearchParams();
        Object.entries({ country: selected, state, days, city, ...next }).forEach(([key,value]) => {
            if (key === "country") query.set(key, value || "all");
            else if (value) query.set(key, value);
        });
        const url = "/trip/routes?" + query.toString();
        if (push) history.push(url);
        else history.replace(url);
        window.scrollTo(0, 0);
    }

    function changeArea(nextCountry, nextState) {
        const available = trips.filter(t => (!nextCountry || countryOf(t) === nextCountry) && (!nextState || visits(t, nextState)));
        const nextCity = available.some(t => t.departure === city) ? city : "";
        const keepDays = available.some(t => inRange(t) && (!nextCity || t.departure === nextCity));
        change({ view: "list", country: nextCountry, state: nextState, city: nextCity, days: keepDays ? days : "" });
    }

    const reset = () => change({ view: "list", country: "", state: "", days: "", city: "" });
    return <div className="tr-wrap tr-road">
        <div className="road-filters">
            <Country value={selected} set={value => changeArea(value, "")}/>
            <div className="road-options">
                <DayFilter min={min} max={max} range={range}
                    set={value => change({ view: "list", days: dayParam(value, min, max) })}/>
                <Filter label="出发城市" icon="pin" value={city} set={value => change({ view: "list", city: value })}>
                    {cities.map(c => <option key={c}>{c}</option>)}
                </Filter>
                {filtered && <button className="road-reset" onClick={reset}>重置</button>}
            </div>
            {!directory && <button className="road-browse" onClick={() => change({ view: "list" })}>
                <Icon name="grid" size={17}/>浏览 {results.length} 条路线
            </button>}
            {directory && <span className="road-count" role="status">共 {results.length} 条路线</span>}
            <div className="road-regions" role="group" aria-label={selected === "AU" ? "选择州或领地" : "选择地区"}>
                {["", ...regionCodes].map(code => <button key={code} aria-pressed={state === code}
                    onClick={() => changeArea(selected, code)}>
                    {regions[code] || "全部地区"}
                </button>)}
            </div>
        </div>
        {directory ? <section className="road-catalog" aria-label="路线目录">
            {results.map(t => <button key={t.id} className="road-card" onClick={() => change({ route: t.id }, true)}>
                <span className="road-thumb"><img loading="lazy" src={photo(t.cover)} alt=""/><b>{duration(t)}</b></span>
                <strong>{t.name}</strong>
                <span className="road-origin"><Icon name="pin" size={14}/>{country[countryOf(t)]} · {t.departure}出发<Icon name="arrow" size={17}/></span>
            </button>)}
            {!results.length && <div className="tr-empty">没有符合条件的路线，试试其他天数或出发城市。<button onClick={reset}>查看全部路线</button></div>}
        </section> : <Journal current={current} actions={actions} key={current.id}/>}
        <div className="road-support">
            {["sydney-melbourne","australia-car-hire","nz-basics"].map(id => <button key={id} onClick={() => actions.open(id)}>{byId[id].title}<Icon name="arrow" size={16}/></button>)}
        </div>
    </div>;
}
