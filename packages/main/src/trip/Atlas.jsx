import React, { useEffect, useRef, useState } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Icon, Country, SearchField, byId, places, matches, photo, Card, Save } from "./common";
import geography from "./map";
import { groupPlaces, placeLabels, popupLayout } from "./atlasLayout";
import "./atlas.css";

// These pins get photos and first choice of label position, regardless of zoom.
const featured = {
    AU: ["sydney", "melbourne", "great-barrier-reef", "tasmania", "perth", "uluru", "brisbane"],
    NZ: ["queenstown", "auckland", "tekapo", "wellington", "christchurch", "rotorua"],
};
const names = {
    "mount-cook": "库克山", "paihia": "派希亚", "north-island": "北岛", "south-island": "南岛",
    "kuranda": "库兰达", "coromandel": "科罗曼德", "waitomo": "怀托摩", "puffing-billy": "丹德农山",
    "merimbula": "梅林布拉", "batemans-bay": "贝特曼斯湾", "wilsons-prom": "威尔逊岬",
};
const maxZoom = 16;
const clamp = (n, max) => Math.min(max, Math.max(0, n));

function useWheelZoom(area, setCamera, baseScale, w, h) {
    useEffect(() => {
        const element = area.current;
        if (!baseScale) return;
        function wheel(event) {
            if (!event.deltaY || event.ctrlKey || event.metaKey || event.target.closest(".atlas-popup")) return;
            event.preventDefault();
            const rect = element.getBoundingClientRect();
            const dx = event.clientX - rect.left - rect.width / 2;
            const dy = event.clientY - rect.top - rect.height / 2;
            const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1;
            const factor = Math.exp(-event.deltaY * unit / 400);
            setCamera(current => {
                const zoom = Math.max(1, Math.min(maxZoom, current.zoom * factor));
                if (zoom === current.zoom) return current;
                if (zoom === 1) return { zoom };
                // Keep the map coordinate under the cursor fixed as its scale changes.
                const [x, y] = current.center || [w / 2, h / 2];
                const offset = (1 / current.zoom - 1 / zoom) / baseScale;
                return { zoom, center: [clamp(x + dx * offset, w), clamp(y + dy * offset, h)] };
            });
        }
        element.addEventListener("wheel", wheel, { passive: false });
        return () => element.removeEventListener("wheel", wheel);
    }, [area, setCamera, baseScale, w, h]);
}

function Land({ map, selected, w, h }) {
    return <>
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
    </>;
}

function Preview({ guide, nearby, actions, choose, close, zoomIn, read }) {
    const panel = useRef();
    useEffect(() => {
        panel.current.scrollTop = 0;
        panel.current.focus({ preventScroll: true });
    }, [guide.id]);
    return <section className="atlas-preview" role="dialog" aria-label="目的地预览" tabIndex={-1} ref={panel}>
        <div className="atlas-preview-head">
            <img src={photo(guide.cover)} alt=""/>
            <div aria-live="polite">
                <h2>{guide.title}</h2>
                <span className="tr-en">{guide.en}</span>
                <span className="tr-region"><Icon name="pin" size={14}/>{guide.region}</span>
            </div>
            <button aria-label="关闭预览" onClick={close}><Icon name="close" size={18}/></button>
        </div>
        <p>{guide.summary}</p>
        <div className="atlas-actions">
            <button className="tr-cta" onClick={read}>阅读攻略 <Icon name="arrow" size={17}/></button>
            <Save guide={guide} {...actions}/>
        </div>
        {nearby.length > 1 && <div className="atlas-nearby">
            <div>此处有 {nearby.length} 个目的地
                {zoomIn && <button onClick={zoomIn}><Icon name="plus" size={15}/> 放大区域</button>}
            </div>
            {nearby.map(g => <button key={g.id} data-place={g.id} aria-pressed={guide.id === g.id}
                onClick={() => choose(g.id)}>{g.title}</button>)}
        </div>}
    </section>;
}

function MapPanel({ selected, area, viewport, groups, active, choose, highlighted, setHighlight, move, zoomTo, close, children }) {
    const start = useRef();
    const dragged = useRef(false);
    const { width, height, w, h, scale, zoom, cx, cy, compact } = viewport;
    const left = width / 2 - cx * scale;
    const top = height / 2 - cy * scale;
    const markers = groups.map(group => {
        const ids = group.places.map(g => g.id);
        const id = [active, highlighted].find(key => ids.includes(key)) || ids[0];
        return {
            id, ids, size: group.size, name: names[id] || byId[id].title,
            main: group.places[0].featured || groups.length === 1,
            x: left + group.x * scale, y: top + group.y * scale,
        };
    }).filter(m => m.x >= 0 && m.x <= width && m.y >= 0 && m.y <= height);
    const labels = placeLabels(markers, width, height, compact);
    const anchor = markers.find(marker => marker.ids.includes(active));
    const popup = anchor && popupLayout(anchor, viewport);
    function pan(event) {
        if (!start.current) return;
        const [x, y, fromX, fromY] = start.current;
        if (Math.hypot(event.clientX - x, event.clientY - y) > 4) dragged.current = true;
        move(fromX + (x - event.clientX) / scale, fromY + (y - event.clientY) / scale);
    }
    return <div className="atlas-view" aria-label="目的地地图" ref={area}
        onPointerDown={e => {
            if (!e.isPrimary || e.target.closest("button, a, .atlas-popup")) return;
            dragged.current = false;
            if (zoom === 1) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            start.current = [e.clientX, e.clientY, cx, cy];
        }}
        onClick={e => { if (e.target === e.currentTarget && !dragged.current) close(); }}
        onPointerMove={pan} onLostPointerCapture={() => { start.current = null; }}
        style={{ touchAction: zoom === 1 ? "pan-y" : "none", cursor: zoom > 1 ? "grab" : "auto" }}>
        <div className="atlas-compass" aria-hidden="true"><b>N</b>
            <svg width="38" height="38" viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" opacity=".6"/>
                <path d="M20 0 25 20 20 40 15 20Z" fill="white"/><path d="M20 0 25 20H15Z" fill="currentColor"/><path d="M0 20h10m20 0h10" stroke="currentColor"/></svg>
        </div>
        <div className={"atlas-plane atlas-" + selected + (zoom > 1 ? " is-zoomed" : "")} style={{ left, top, width: w * scale, height: h * scale }}>
            <Land map={geography[selected]} selected={selected} w={w} h={h}/>
        </div>
        {markers.map(({ id, ids, x, y, main, size, name }) => {
            const grouped = ids.length > 1;
            const label = grouped ? byId[id].title + "附近的 " + ids.length + " 个目的地" : byId[id].title;
            return <button key={ids[0]} data-place={id} data-members={grouped ? ids.join(" ") : undefined}
                aria-label={"预览" + label} aria-haspopup="dialog" aria-pressed={ids.includes(active)} title={label}
                className={"atlas-marker" + (main ? " is-main" : "") + (ids.includes(highlighted) ? " is-hot" : "")}
                style={{ left: x, top: y, "--pin-size": size + "px" }}
                onPointerEnter={e => { if (e.pointerType === "mouse") setHighlight(id); }} onPointerLeave={() => setHighlight("")}
                onClick={() => choose(id)}>
                <i>{main && <img draggable="false" src={photo(byId[id].cover)} alt=""/>}{grouped && <b>{ids.length}</b>}</i>
                {labels[id] && <span style={labels[id]}>{name}</span>}
            </button>;
        })}
        <div className="atlas-zoom">
            <button aria-label="放大地图" disabled={zoom >= maxZoom} onClick={() => zoomTo(zoom * 2)}><Icon name="plus"/></button>
            <button aria-label="缩小地图" disabled={zoom <= 1} onClick={() => zoomTo(zoom / 2)}><Icon name="minus"/></button>
            <button aria-label="复位地图" onClick={() => zoomTo(1)}><Icon name="center"/></button>
        </div>
        {popup && <div className={"atlas-popup opens-" + popup.side} style={popup.style}>{children}</div>}
        <small className="atlas-credit">地图数据 Natural Earth　·　攻略与图片 澳新通</small>
    </div>;
}

function Destinations({ actions, selected, change, mapView }) {
    const initial = mapView.current?.country === selected ? mapView.current : {};
    const [query, setQuery] = useState(initial.query || "");
    const [highlighted, setHighlight] = useState("");
    const [active, setActive] = useState(initial.active || "");
    const [{ zoom, center }, setCamera] = useState({ zoom: initial.zoom || 1, center: initial.center });
    const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
    const listRef = useRef();
    const area = useRef();
    const map = geography[selected];
    const [, , w, h] = map.viewBox.split(" ").map(Number);
    const compact = width <= 620;
    const [cx, cy] = center || [w / 2, h / 2];
    const baseScale = Math.min(width * .8 / w, height * .81 / h);
    const scale = baseScale * zoom;
    useWheelZoom(area, setCamera, baseScale, w, h);
    const viewport = { width, height, w, h, compact, zoom, cx, cy, scale };
    const order = selected === "AU" ? ["sydney","melbourne","great-barrier-reef","great-ocean-road","tasmania"] : ["queenstown","auckland","tekapo","milford-sound","hobbiton"];
    const list = [...order.map(id => byId[id]), ...places.filter(g => g.country === selected && !order.includes(g.id))].filter(g => matches(g,query));
    const points = list.map(g => ({ ...g, featured: featured[selected].includes(g.id) }))
        .sort((a,b) => Number(b.featured) - Number(a.featured));
    const groups = scale ? groupPlaces(points, map.pins, scale, compact) : [];
    const nearby = groups.find(group => group.places.some(g => g.id === active));

    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect));
        observer.observe(area.current);
        return () => observer.disconnect();
    }, []);
    function read() {
        mapView.current = { country: selected, active, zoom, center, query };
        actions.open(active);
    }
    function zoomTo(level) {
        setCamera(level <= 1 ? { zoom: 1 } : {
            zoom: Math.min(maxZoom, level),
            center: center || map.pins[active],
        });
    }
    function move(x, y) {
        setCamera({ zoom, center: [clamp(x, w), clamp(y, h)] });
    }
    function close() {
        if (!active) return;
        area.current.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
        setActive("");
    }
    function choose(id, fromList = false) {
        setActive(id);
        setHighlight("");
        if (fromList && zoom > 1) setCamera({ zoom, center: map.pins[id] });
        if (window.matchMedia("(max-width: 700px)").matches) {
            area.current.scrollIntoView({ block: "nearest" });
        }
    }
    function zoomIn() {
        // Frame the whole group around the selected place, even on a small screen.
        const [x, y] = map.pins[active];
        const furthest = Math.max(...nearby.places.map(g => {
            const [px, py] = map.pins[g.id];
            return Math.hypot(px - x, py - y) * scale;
        }));
        let level = zoom * 2;
        while (level < maxZoom && furthest * (level * 2 / zoom) < Math.min(width, height) * .42) level *= 2;
        setCamera({ zoom: Math.min(level, maxZoom), center: map.pins[active] });
        area.current.scrollIntoView({ block: "nearest" });
    }
    function search(value) {
        setQuery(value);
        setHighlight("");
        setActive("");
        zoomTo(1);
        listRef.current.scrollTop = 0;
    }
    const listActions = { ...actions, open: id => choose(id, true) };
    return <div className="tr-atlas" onKeyDown={e => { if (e.key === "Escape") close(); }}>
        <div className="atlas-side">
            <div className="atlas-head">
                <h1>探索目的地</h1>
                <Country value={selected} set={c => c === selected ? search("") : change(c)} all={false}/>
                <SearchField placeholder="搜索城市、地区或景点" query={query} set={search}/>
            </div>
            <div className="atlas-list" ref={listRef}>
                <p>{list.length} 个目的地
                    {groups.length < list.length && <span>地图上的数字表示目的地数量</span>}
                </p>
                {list.map(g => <div key={g.id} className={active === g.id ? "is-selected" : highlighted === g.id ? "is-highlighted" : ""}
                    onMouseEnter={() => setHighlight(g.id)} onMouseLeave={() => setHighlight("")}>
                    <Card guide={g} actions={listActions} compact/></div>)}
                {!list.length && <button className="atlas-clear" onClick={() => search("")}>未找到目的地，清空搜索</button>}
            </div>
        </div>
        <MapPanel selected={selected} area={area} viewport={viewport} groups={groups} active={active}
            choose={choose} highlighted={highlighted} setHighlight={setHighlight} move={move} zoomTo={zoomTo} close={close}>
            {nearby && <Preview guide={byId[active]} nearby={nearby.places} actions={actions} choose={choose}
                read={read} close={close} zoomIn={zoom < maxZoom ? zoomIn : null}/>}
        </MapPanel>
    </div>;
}

export default function Atlas({ actions, mapView }) {
    const history = useHistory();
    const location = useLocation();
    const selected = new URLSearchParams(location.search).get("country") === "NZ" ? "NZ" : "AU";
    return <Destinations key={selected} selected={selected} actions={actions} mapView={mapView} change={c => history.replace("/trip/map?country=" + c)}/>;
}
