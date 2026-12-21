import React, { useRef, useState } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Icon, Country, SearchField, byId, places, matches, photo, Card } from "./common";
import geography from "./map";
import "./atlas.css";

// Show a legible selection at the country scale. Filtering reveals nearby stops.
const pins = {
    AU: ["sydney", "great-barrier-reef", "perth", "uluru", "melbourne", "brisbane", "tasmania", "adelaide", "cairns"],
    NZ: ["auckland", "taupo", "wellington", "christchurch", "queenstown", "mount-cook", "dunedin", "paihia"],
};
const names = { "mount-cook": "库克山", "great-barrier-reef": "大堡礁", "tasmania": "塔斯马尼亚", "paihia": "派希亚" };

function MapPanel({ selected, list, open, highlighted, setHighlight, filtered }) {
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState([0,0]);
    const start = useRef();
    const area = useRef();
    const map = geography[selected];
    const [, , w, h] = map.viewBox.split(" ").map(Number);
    const focus = filtered ? list.map(g => g.id) : pins[selected];
    const visible = highlighted && !focus.includes(highlighted) ? [...focus, highlighted] : focus;
    const reset = () => { setZoom(1); setOffset([0,0]); };
    function pan(event) {
        if (!start.current) return;
        const el = area.current;
        const clamp = (n,range) => Math.min(range, Math.max(-range,n));
        const [x,y,left,top] = start.current;
        setOffset([clamp(left + event.clientX - x, el.clientWidth * zoom * .38), clamp(top + event.clientY - y, el.clientHeight * zoom * .38)]);
    }
    return <div className="atlas-view" aria-label="目的地地图" ref={area}
        onPointerDown={e => {
            if (e.target.closest("button, a") || zoom === 1) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            start.current = [e.clientX, e.clientY, ...offset];
        }}
        onPointerMove={pan} onLostPointerCapture={() => { start.current = null; }}
        style={{ touchAction: zoom === 1 ? "pan-y" : "none", cursor: zoom > 1 ? "grab" : "auto" }}>
        <div className="atlas-compass" aria-hidden="true"><b>N</b>
            <svg width="38" height="38" viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" opacity=".6"/>
                <path d="M20 0 25 20 20 40 15 20Z" fill="white"/><path d="M20 0 25 20H15Z" fill="currentColor"/><path d="M0 20h10m20 0h10" stroke="currentColor"/></svg>
        </div>
        <div className={"atlas-plane atlas-" + selected} style={{aspectRatio:w + " / " + h, width:"min(77cqw," + (80*w/h) + "cqh)", transform:"translate(-50%,-50%) translate(" + offset[0] + "px," + offset[1] + "px) scale(" + zoom + ")" }}>
            <svg viewBox={map.viewBox} aria-hidden="true" className="atlas-land">
                <defs>
                    <linearGradient id="tr-land" x2=".6" y2="1"><stop stopColor="#e0ebcb"/><stop offset=".45" stopColor="#f6efcf"/><stop offset=".64" stopColor="#f6e9c8"/><stop offset="1" stopColor="#c9e5c9"/></linearGradient>
                    <clipPath id="landclip">{map.paths.map((d,i) => <path d={d} key={i} clipRule="evenodd"/>)}</clipPath>
                </defs>
                <g strokeLinejoin="round" fill="none">
                    {[42,22,6].map(n => <path key={n} d={map.paths.join(" ")} stroke="#fafff9" strokeWidth={n} opacity={n === 6 ? .65 : .28}/>)}
                </g>
                <g clipPath="url(#landclip)">
                    <rect width={w} height={h} fill="url(#tr-land)"/>
                    {map.paths.map((d,i) => <path key={i} d={d} stroke="#c6bf9f" fill="none" strokeWidth="1.6" strokeLinejoin="round" strokeDasharray="5 4"/>)}
                </g>
            </svg>
            {selected === "AU" && <><span className="atlas-word">AUSTRALIA</span><span className="atlas-ocean">Indian Ocean</span></>}
            {selected === "NZ" && <span className="atlas-ocean">Tasman Sea</span>}
            {visible.map(id => {
                const [x,y] = map.pins[id];
                const g = byId[id];
                const major = pins[selected].slice(0,6).includes(id) || (filtered && list.length === 1) || !focus.includes(id);
                return <button key={id} data-place={id} aria-label={"在地图上打开" + g.title} className={"atlas-marker " + (major ? "is-main " : "") + (id === highlighted ? "is-hot" : "")}
                    style={{left: x/w*100+"%",top:y/h*100+"%", "--pin-scale": 1/zoom}}
                    onPointerEnter={e => { if (e.pointerType === "mouse") setHighlight(id); }} onPointerLeave={() => setHighlight("")}
                    onFocus={() => setHighlight(id)} onBlur={() => setHighlight("")} onClick={() => open(id)}>
                    <i>{major && <img draggable="false" src={photo(g.cover)} alt=""/>}</i><span>{names[id] || g.title}</span>
                </button>;
            })}
        </div>
        <div className="atlas-zoom">
            <button aria-label="放大地图" disabled={zoom >= 2.5} onClick={() => setZoom(zoom + .5)}><Icon name="plus"/></button>
            <button aria-label="缩小地图" disabled={zoom <= 1} onClick={() => { setZoom(zoom - .5); setOffset([0,0]); }}><Icon name="minus"/></button>
            <button aria-label="复位地图" onClick={reset}><Icon name="center"/></button>
        </div>
        <small className="atlas-credit">地图数据 Natural Earth　·　攻略与图片 澳新通</small>
    </div>;
}

export default function Atlas({ actions }) {
    const history = useHistory();
    const location = useLocation();
    const selected = new URLSearchParams(location.search).get("country") === "NZ" ? "NZ" : "AU";
    const [query,setQuery] = useState("");
    const [highlighted,setHighlight] = useState("");
    const listRef = useRef(null);
    const order = selected === "AU" ? ["sydney","melbourne","great-barrier-reef","great-ocean-road","tasmania"] : ["queenstown","auckland","tekapo","milford-sound","hobbiton"];
    const list = [...order.map(id => byId[id]), ...places.filter(g => g.country === selected && !order.includes(g.id))].filter(g => matches(g,query));
    function change(c) {
        setQuery(""); setHighlight(""); listRef.current.scrollTop = 0;
        history.replace("/trip/map?country=" + c);
    }
    return <div className="tr-atlas">
        <div className="atlas-side">
            <div className="atlas-head">
                <h1>探索目的地</h1>
                <Country value={selected} set={change} all={false}/>
                <SearchField placeholder="搜索城市、地区或景点" query={query} set={q => { setQuery(q); listRef.current.scrollTop = 0; }}/>
            </div>
            <div className="atlas-list" ref={listRef}>
                <p>{list.length} 个目的地</p>
                {list.map(g => <div key={g.id} className={highlighted === g.id ? "is-highlighted" : ""}
                    onMouseEnter={() => setHighlight(g.id)} onMouseLeave={() => setHighlight("")}>
                    <Card guide={g} actions={actions} compact/></div>)}
                {!list.length && <button className="atlas-clear" onClick={() => setQuery("")}>未找到目的地，清空搜索</button>}
            </div>
        </div>
        <MapPanel key={selected} selected={selected} list={list} filtered={!!query.trim()} highlighted={highlighted} setHighlight={setHighlight} open={actions.open}/>
    </div>;
}
