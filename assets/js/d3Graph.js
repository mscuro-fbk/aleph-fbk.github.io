// Research-topics graph on the homepage.
//
// Data: /assets/json/d3Graph.json. Each node has
//   id (label), group (Applications | Topics | SubTopics), radius, color, strokewidth,
//   icon (SVG sprite reference), and optionally
//   click: a page to open (topic pages), and
//   tag:   a publication tag (see _data/tags.yml); without `click`, the node opens
//          /publications/?topics=<tag>.
// Nodes with neither are drawn but not clickable.
//
// Layout: the graph is laid out in real pixels across the width of its column and drawn
// at 1:1 scale, so labels use the page's body text size. A force simulation is run to
// rest before drawing, with a collision force so nodes and labels do not overlap, and
// nodes are kept inside the column; the SVG height follows the result.

import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";

const GROUPS = [
    { id: "Applications", label: "Application areas" },
    { id: "Topics", label: "Research topics" },
    { id: "SubTopics", label: "Techniques" },
];
const MAX_LINE = 16;         // characters per label line before wrapping
const NODE_SCALE = 0.65;     // ring width relative to strokewidth in the JSON

function target(d) {
    if (d.click) return d.click;
    if (d.tag) return "/publications/?topics=" + encodeURIComponent(d.tag);
    return null;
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

function layout(data, width, font) {
    const narrow = width < 640;
    const nodes = data.nodes.map(d => {
        const r = d.radius * 0.5 + 6, sw = d.strokewidth * NODE_SCALE;   // 40 -> 26px, 20 -> 16px
        const lines = wrap(d.id);
        const labelW = Math.max(...lines.map(l => l.length)) * font * 0.62;
        return { ...d, r, sw, lines, font, labelW,
                 labelH: lines.length * font * 1.25,
                 collide: Math.max(r + sw, labelW / 2) + 10 };
    });
    const links = data.links.map(d => ({ ...d }));
    const sim = d3.forceSimulation(nodes)
        .force("link", d3.forceLink(links).id(d => d.id).distance(narrow ? 90 : 120).strength(0.5))
        .force("charge", d3.forceManyBody().strength(narrow ? -300 : -450))
        .force("collide", d3.forceCollide(d => d.collide).iterations(3))
        .force("x", d3.forceX(width / 2).strength(narrow ? 0.1 : 0.03))
        .force("y", d3.forceY(0).strength(narrow ? 0.03 : 0.1))
        .on("tick", () => keepInside(nodes, width))
        .stop();
    for (let i = 0; i < 400; i++) { sim.tick(); keepInside(nodes, width); }
    return { nodes, links, sim };
}

// Horizontal limits: the node and its label stay inside the column.
function keepInside(nodes, width) {
    for (const n of nodes) {
        const half = Math.max(n.r + n.sw, n.labelW / 2) + 4;
        n.x = Math.max(half, Math.min(width - half, n.x));
    }
}

function verticalExtent(nodes) {
    let y0 = Infinity, y1 = -Infinity;
    for (const n of nodes) {
        y0 = Math.min(y0, n.y - n.r - n.sw);
        y1 = Math.max(y1, n.y + n.r + n.sw + 6 + n.labelH);
    }
    return [y0 - 12, y1 + 12];
}

function draw(host, data) {
    const width = host.clientWidth;
    const font = parseFloat(getComputedStyle(host).fontSize) || 16;
    const { nodes, links, sim } = layout(data, width, font);
    const [y0, y1] = verticalExtent(nodes);

    host.querySelector("svg")?.remove();
    const svg = d3.select(host).insert("svg", ":first-child")
        .attr("width", width)
        .attr("height", y1 - y0)
        .attr("viewBox", [0, y0, width, y1 - y0])
        .attr("role", "group")
        .attr("aria-label", "Research topics of the unit and how they relate");

    const link = svg.append("g")
        .attr("class", "d3graph-connection-line")
        .selectAll("line")
        .data(links)
        .join("line")
        .attr("stroke-width", d => Math.sqrt(d.value));

    const node = svg.append("g")
        .selectAll("g")
        .data(nodes)
        .join("g")
        .attr("class", d => "d3graph-node" + (target(d) ? " is-link" : ""))
        .attr("transform", d => `translate(${d.x},${d.y})`);

    node.filter(d => target(d))
        .attr("tabindex", 0)
        .attr("role", "link")
        .attr("aria-label", d => d.click ? `${d.id}: topic page` : `${d.id}: publications`)
        .on("click", (event, d) => { if (!event.defaultPrevented) location.href = target(d); })
        .on("keydown", (event, d) => { if (event.key === "Enter") location.href = target(d); })
        .append("title")
        .text(d => d.click ? `Open the ${d.id} page` : `Show publications on ${d.id}`);

    node.append("circle")
        .attr("class", "d3graph-node-circle")
        .attr("r", d => d.r)
        .attr("stroke", d => d.color)
        .attr("stroke-width", d => d.sw);

    node.append("use")
        .attr("class", "d3graph-node-icon")
        .attr("x", d => -d.r * 0.55)
        .attr("y", d => -d.r * 0.55)
        .attr("width", d => d.r * 1.1)
        .attr("height", d => d.r * 1.1)
        .attr("href", d => d.icon);

    node.append("text")
        .attr("class", "d3graph-node-label")
        .attr("text-anchor", "middle")
        .style("font-size", d => d.font + "px")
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
    function blur() {
        svg.classed("has-focus", false);
        node.classed("is-near", false);
        link.classed("is-near", false);
    }
    node.on("mouseenter focus", (e, d) => focus(d)).on("mouseleave blur", blur);

    // Dragging still works; the drawing settles back once released.
    function ticked() {
        keepInside(nodes, width);
        for (const n of nodes) n.y = Math.max(y0 + n.r + n.sw, Math.min(y1 - n.r - n.sw - n.labelH - 6, n.y));
        link.attr("x1", d => d.source.x).attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x).attr("y2", d => d.target.y);
        node.attr("transform", d => `translate(${d.x},${d.y})`);
    }
    ticked();
    sim.on("tick", ticked);
    node.call(d3.drag()
        .on("start", (e, d) => { if (!e.active) sim.alphaTarget(0.2).restart(); d.fx = d.x; d.fy = d.y; })
        .on("drag", (e, d) => { d.fx = e.x; d.fy = e.y; })
        .on("end", (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }));
}

function legend(host, data) {
    const used = new Set(data.nodes.map(n => n.group));
    const el = document.createElement("div");
    el.className = "d3graph-legend";
    for (const g of GROUPS.filter(g => used.has(g.id))) {
        const color = data.nodes.find(n => n.group === g.id).color;
        const item = document.createElement("span");
        item.innerHTML = `<i style="border-color:${color}"></i>`;
        item.append(g.label);
        el.append(item);
    }
    const hint = document.createElement("span");
    hint.className = "d3graph-legend-hint";
    hint.textContent = "Click a topic to open its page or the related publications";
    el.append(hint);
    host.append(el);
}

fetch("/assets/json/d3Graph.json")
    .then(r => r.json())
    .then(data => {
        // Rendered into #d3jsGraph if the page provides it, else appended to the section.
        let host = document.getElementById("d3jsGraph");
        if (!host) {
            host = document.createElement("div");
            host.id = "d3jsGraph";
            document.querySelector(".section").append(host);
        }
        draw(host, data);
        legend(host, data);
        // Re-layout when the column width changes (window resize, rotation).
        let lastWidth = host.clientWidth, timer;
        window.addEventListener("resize", () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                if (Math.abs(host.clientWidth - lastWidth) > 40) { lastWidth = host.clientWidth; draw(host, data); }
            }, 150);
        });
    });
