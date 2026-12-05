// Research graph on the homepage.
//
// Built from /assets/json/research-graph.json, which Jekyll generates from
// _data/tags.yml and _data/publications.yml (see that file), so the graph always
// matches the publication tags:
//   - one node per tag: areas (kind application / research) are the big vermillion and
//     blue nodes, topics (kind technique) are the small green leaves. A topic is only
//     drawn once it has minTopicPapers publications (set in research-graph.json), so the
//     graph shows lines of work, not one-off papers; the Publications page still lists
//     every topic;
//   - an edge between an area and a topic, or between two topics, when at least one
//     publication carries both tags (area-area pairs are left out: most publications
//     have more than one area and those edges would hide the structure);
//   - the area of a circle is proportional to its number of publications (the same
//     scale for areas and topics, with a minimum size so icons stay legible), and the
//     badge on it gives the number.
// A node opens its `page` from tags.yml if it has one, else the Publications page
// filtered on the tag. /?topic=<tag>#d3jsGraph highlights that node on load (used by
// the Publications page).
//
// Layout: the graph is laid out in real pixels across the width of its column and drawn
// at 1:1 scale, so labels use the page's body text size. A force simulation is run to
// rest before drawing, with a force that keeps nodes and their labels apart, and
// nodes are kept inside the column; the SVG height follows the result.

import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";

// Tag kinds (_data/tags.yml) drawn as areas; every other kind (technique) is a topic.
const AREA_KINDS = ["application", "research"];
const ICONS = "/assets/svg/fontawesome-6.4.0/icons.svg#";
const MAX_LINE = 16;         // characters per label line before wrapping
// Areas sit on an ellipse in this order (neighbours share most topics); areas not in
// the list are appended. Topics settle between the areas they belong to.
const AREA_ORDER = ["CloudComputing", "AccessControl", "IoT", "Compliance", "Cryptanalysis",
                    "DecentralizationOfTrust", "EVoting", "DigitalIdentity",
                    "PrivacyEnhancingCryptography"];
// Circle radius: area proportional to the number of publications, R_MAX for the tag
// with the most, never below R_MIN.
const R_MAX = 30, R_MIN = 10;
const ICON_MAX = 26;
const GAP = 10;              // minimum space between two nodes' boxes (see separate())

function isArea(tag) { return AREA_KINDS.includes(tag.kind); }

function icon(d) { return Math.min(d.r * 1.1, ICON_MAX); }

function target(d) {
    return d.page || "/publications/?topics=" + encodeURIComponent(d.id);
}

function wrap(label) {
    const words = label.split(" ");
    const lines = [];
    let line = "";
    for (const w of words) {
        if (line && (line + " " + w).length > MAX_LINE) { lines.push(line); line = w; }
        else line = line ? line + " " + w : w;
    }
    if (line) lines.push(line);
    return lines;
}

// Whether a tag gets a node: areas with at least one publication, topics with at least
// minTopicPapers. (assets/js/custom.js applies the same rule to the "See it on the
// research map" link on the Publications page.)
function onGraph(tag, count, data) {
    return (count[tag.id] || 0) >= (isArea(tag) ? 1 : data.minTopicPapers || 1);
}

// Nodes, edges and counts from the tag list and the publications' tag lists.
function buildGraph(data) {
    const count = {}, pair = {};
    for (const tags of data.publications) {
        for (const t of tags) count[t] = (count[t] || 0) + 1;
        for (let i = 0; i < tags.length; i++)
            for (let j = i + 1; j < tags.length; j++) {
                const k = [tags[i], tags[j]].sort().join("\u0000");
                pair[k] = (pair[k] || 0) + 1;
            }
    }
    const shown = new Map(data.tags.filter(t => onGraph(t, count, data)).map(t => [t.id, t]));
    const nodes = [...shown.values()].map(t => ({ ...t, area: isArea(t), count: count[t.id] }));
    const links = [];
    for (const [k, n] of Object.entries(pair)) {
        const [a, b] = k.split("\u0000");
        const ta = shown.get(a), tb = shown.get(b);
        if (!ta || !tb || (isArea(ta) && isArea(tb))) continue;
        links.push({ source: a, target: b, value: n, between: isArea(ta) || isArea(tb) ? "area" : "topics" });
    }
    return { nodes, links };
}

function rank(id) {
    const i = AREA_ORDER.indexOf(id);
    return i < 0 ? AREA_ORDER.length : i;
}

function layout(graph, width, font, measure) {
    const narrow = width < 640;
    const most = d3.max(graph.nodes, d => d.count);
    const nodes = graph.nodes.map(d => {
        const r = Math.max(R_MIN, R_MAX * Math.sqrt(d.count / most)), sw = d.area ? 5 : 3;
        const lines = wrap(d.text);
        const labelW = Math.max(...lines.map(measure));
        return { ...d, r, sw, lines, font, labelW,
                 labelH: lines.length * font * 1.25,
                 // the circle, its count badge and the label below it, around (x, y)
                 box: { w: Math.max(2 * (r + sw), labelW),
                        top: -(r + sw) - 8, bottom: r + sw + 4 + lines.length * font * 1.25 } };
    });
    const links = graph.links.map(d => ({ ...d }));

    // On wide screens, pin the areas on an ellipse; on phones there is no room for a
    // ring, so areas are placed in a column and left free to move.
    const areas = nodes.filter(n => n.area)
        .sort((a, b) => rank(a.id) - rank(b.id));
    // a narrower ring is made taller, to keep about the same room inside it
    const rx = Math.min(width / 2 - 110, 420), ry = Math.min(400, 250 * 420 / rx);
    areas.forEach((n, i) => {
        if (narrow) { n.x = width / 2 + (i % 2 ? 60 : -60); n.y = i * 180; return; }
        const t = -Math.PI / 2 + (2 * Math.PI * i) / areas.length;
        n.fx = n.x = width / 2 + rx * Math.cos(t);
        n.fy = n.y = ry * Math.sin(t);
    });
    // start each topic at the centre of its areas
    nodes.filter(n => !n.area).forEach((n, i) => {
        const jx = 15 * Math.cos(i * 2.4), jy = 15 * Math.sin(i * 2.4);   // fixed, small spread
        const mine = links.filter(l => l.between === "area" && (l.source === n.id || l.target === n.id))
            .map(l => nodes.find(m => m.id === (l.source === n.id ? l.target : l.source)));
        if (mine.length) {
            n.x = d3.mean(mine, m => m.x) + jx;
            n.y = d3.mean(mine, m => m.y) + jy;
        } else { n.x = width / 2 + jx; n.y = jy; }
    });

    const sim = d3.forceSimulation(nodes)
        .force("link", d3.forceLink(links).id(d => d.id)
            .distance(d => d.between === "area" ? (narrow ? 80 : 100) : 90)
            .strength(d => d.between === "area" ? 0.25 : 0.03))
        .force("charge", d3.forceManyBody().strength(narrow ? -250 : -350))
        .force("collide", d3.forceCollide(d => Math.max(d.r + d.sw, d.labelW / 2) + 10).iterations(3))
        .force("boxes", () => separate(nodes, GAP, (n, dx, dy) => { n.vx += dx / 2; n.vy += dy / 2; }))
        .force("x", d3.forceX(width / 2).strength(narrow ? 0.1 : 0.02))
        .force("y", d3.forceY(narrow ? areas.length * 90 : 0).strength(narrow ? 0.01 : 0.02))
        .stop();
    for (let i = 0; i < 400; i++) { sim.tick(); keepInside(nodes, width); }
    // then move apart whatever still overlaps; if sideways moves keep being undone by
    // the column edges, separate vertically only, and as a last resort move the pinned
    // areas too
    const move = (n, dx, dy) => {
        n.x += dx; n.y += dy;
        if (n.fx != null) { n.fx = n.x; n.fy = n.y; }
    };
    for (let i = 0; i < 400; i++) {
        if (!separate(nodes, GAP, move, i >= 100, i >= 250)) break;
        keepInside(nodes, width);
    }
    return { nodes, links, sim };
}

// Nodes must not overlap: each node has a box holding its circle, count badge and
// label, and boxes stay GAP pixels apart. (The circular collision force alone leaves
// the label under a big circle unprotected.) For every overlapping pair, `push` is
// given the move that separates them along the shorter overlap (or vertically, if
// `vertical`), shared between the two nodes; a pinned node does not move (unless
// `movePinned`), so the other one takes the whole move. Returns whether anything
// overlapped.
function separate(nodes, gap, push, vertical = false, movePinned = false) {
    let any = false;
    for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i], b = nodes[j];
            const ma = movePinned || a.fx == null ? 1 : 0, mb = movePinned || b.fx == null ? 1 : 0;
            if (!ma && !mb) continue;
            const ox = (a.box.w + b.box.w) / 2 + gap - Math.abs(a.x - b.x);
            if (ox <= 0) continue;
            const oy = Math.min(a.y + a.box.bottom, b.y + b.box.bottom)
                     - Math.max(a.y + a.box.top, b.y + b.box.top) + gap;
            if (oy <= 0) continue;
            any = true;
            const share = 1 / (ma + mb);
            if (ox < oy && !vertical) {
                const d = (a.x < b.x ? -ox : ox) * share;
                push(a, d * ma, 0); push(b, -d * mb, 0);
            } else {
                const ca = a.y + (a.box.top + a.box.bottom) / 2, cb = b.y + (b.box.top + b.box.bottom) / 2;
                const d = (ca < cb ? -oy : oy) * share;
                push(a, 0, d * ma); push(b, 0, -d * mb);
            }
        }
    }
    return any;
}

// Horizontal limits: the node and its label stay inside the column.
function keepInside(nodes, width) {
    for (const n of nodes) {
        const half = Math.max(n.r + n.sw, n.labelW / 2) + 4;
        n.x = Math.max(half, Math.min(width - half, n.x));
        if (n.fx != null) n.fx = n.x;
    }
}

function verticalExtent(nodes) {
    let y0 = Infinity, y1 = -Infinity;
    for (const n of nodes) {
        y0 = Math.min(y0, n.y - n.r - n.sw - 12);   // room for the count badge
        y1 = Math.max(y1, n.y + n.r + n.sw + 6 + n.labelH);
    }
    return [y0 - 8, y1 + 12];
}

function draw(host, graph, pinnedTag) {
    const width = host.clientWidth;
    const style = getComputedStyle(host);
    const font = parseFloat(style.fontSize) || 16;
    // label widths in the page font, bold (as when hovered) to be safe
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = `600 ${font}px ${style.fontFamily}`;
    const { nodes, links, sim } = layout(graph, width, font, l => ctx.measureText(l).width);
    const [y0, y1] = verticalExtent(nodes);

    host.querySelector("svg")?.remove();
    const svg = d3.select(host).insert("svg", ":first-child")
        .attr("width", width)
        .attr("height", y1 - y0)
        .attr("viewBox", [0, y0, width, y1 - y0])
        .attr("role", "group")
        .attr("aria-label", "Research areas and topics of the unit, and how they relate through our publications");

    const link = svg.append("g")
        .attr("class", "d3graph-connection-line")
        .selectAll("line")
        .data(links)
        .join("line")
        .attr("class", d => "is-" + d.between)
        .attr("stroke-width", d => Math.min(1 + d.value * 0.6, 4));

    const node = svg.append("g")
        .selectAll("g")
        .data(nodes)
        .join("g")
        .attr("class", "d3graph-node is-link")
        .attr("transform", d => `translate(${d.x},${d.y})`)
        .attr("tabindex", 0)
        .attr("role", "link")
        .attr("aria-label", d => `${d.text}: ${d.count} publication${d.count > 1 ? "s" : ""}`)
        .on("click", (event, d) => { if (!event.defaultPrevented) location.href = target(d); })
        .on("keydown", (event, d) => { if (event.key === "Enter") location.href = target(d); });

    node.append("title")
        .text(d => {
            const papers = `${d.count} publication${d.count > 1 ? "s" : ""}`;
            return d.page ? `Open the ${d.text} page (${papers})` : `Show the ${papers} on ${d.text}`;
        });

    node.append("circle")
        .attr("class", "d3graph-node-circle")
        .attr("r", d => d.r)
        .attr("stroke", d => d.color)
        .attr("stroke-width", d => d.sw);

    node.append("use")
        .attr("class", "d3graph-node-icon")
        .attr("x", d => -icon(d) / 2)
        .attr("y", d => -icon(d) / 2)
        .attr("width", icon)
        .attr("height", icon)
        .attr("href", d => ICONS + d.icon);

    // Publication-count badge, top right of the circle
    const badge = node.append("g")
        .attr("class", "d3graph-node-count")
        .attr("transform", d => { const o = (d.r + d.sw / 2) * 0.71 + 5; return `translate(${o},${-o})`; });
    badge.append("circle").attr("r", 9).attr("stroke", d => d.color);
    badge.append("text").attr("text-anchor", "middle").attr("dy", "0.35em").text(d => d.count);

    node.append("text")
        .attr("class", "d3graph-node-label")
        .attr("text-anchor", "middle")
        .selectAll("tspan")
        .data(d => d.lines.map((l, i) => ({ l, i, d })))
        .join("tspan")
        .attr("x", 0)
        .attr("y", t => t.d.r + t.d.sw + 4 + t.d.font * (0.95 + 1.25 * t.i))
        .text(t => t.l);

    // Hover/focus: highlight a node and its neighbours.
    const neighbours = new Map(nodes.map(n => [n.id, new Set([n.id])]));
    for (const l of links) {
        neighbours.get(l.source.id).add(l.target.id);
        neighbours.get(l.target.id).add(l.source.id);
    }
    function focus(d) {
        const near = neighbours.get(d.id);
        svg.classed("has-focus", true);
        node.classed("is-near", n => near.has(n.id));
        link.classed("is-near", l => l.source.id === d.id || l.target.id === d.id);
    }
    const pinned = pinnedTag && nodes.find(n => n.id === pinnedTag);
    function blur() {
        svg.classed("has-focus", false);
        node.classed("is-near", false).classed("is-pinned", false);
        link.classed("is-near", false);
        if (pinned) { focus(pinned); node.classed("is-pinned", n => n === pinned); }
    }
    node.on("mouseenter focus", (e, d) => { node.classed("is-pinned", false); focus(d); })
        .on("mouseleave blur", blur);
    blur();

    // Dragging still works; the drawing settles back once released.
    function ticked() {
        keepInside(nodes, width);
        for (const n of nodes) n.y = Math.max(y0 + n.r + n.sw + 12, Math.min(y1 - n.r - n.sw - n.labelH - 6, n.y));
        link.attr("x1", d => d.source.x).attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x).attr("y2", d => d.target.y);
        node.attr("transform", d => `translate(${d.x},${d.y})`);
    }
    ticked();
    sim.on("tick", ticked);
    node.call(d3.drag()
        .on("start", (e, d) => { if (!e.active) sim.alphaTarget(0.2).restart(); d.fx = d.x; d.fy = d.y; })
        .on("drag", (e, d) => { d.fx = e.x; d.fy = e.y; })
        .on("end", (e, d) => { if (!e.active) sim.alphaTarget(0); if (!d.area) { d.fx = null; d.fy = null; } }));
}

// Drawn once the web font has loaded too, so labels are measured in it.
Promise.all([
    fetch("/assets/json/research-graph.json", { cache: "no-cache" }).then(r => r.json()),
    document.fonts.ready,
]).then(([data]) => {
    const graph = buildGraph(data);
    const pinnedTag = new URLSearchParams(location.search).get("topic");
    // Rendered into #d3jsGraph if the page provides it, else appended to the section.
    let host = document.getElementById("d3jsGraph");
    if (!host) {
        host = document.createElement("div");
        host.id = "d3jsGraph";
        document.querySelector(".section").append(host);
    }
    draw(host, graph, pinnedTag);
    if (pinnedTag && location.hash === "#d3jsGraph") host.scrollIntoView({ block: "center" });
    // Re-layout when the column width changes (window resize, rotation).
    let lastWidth = host.clientWidth, timer;
    window.addEventListener("resize", () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (Math.abs(host.clientWidth - lastWidth) > 40) { lastWidth = host.clientWidth; draw(host, graph, pinnedTag); }
        }, 150);
    });
});
