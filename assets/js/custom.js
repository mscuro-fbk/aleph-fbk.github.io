// Site-level script. The theme ships an empty /assets/js/custom.js and loads it after
// its own theme.js (theme _includes/footer-scripts.html), so the topic filter is
// already initialised (including any ?topics= URL parameter) when this runs.

// Topic filter: turn the "Filter by Topic" heading into a toggle. On small screens the
// chips are collapsed until the toggle is pressed (CSS in custom.css); on larger screens
// it reads as a plain heading. The toggle shows how many topics are selected.
(function () {
  var box = document.querySelector(".filters");
  var heading = box && box.querySelector("h2");
  if (!heading) return;

  var label = heading.textContent.trim();
  var button = document.createElement("button");
  button.type = "button";
  button.className = "filters-toggle";
  button.setAttribute("aria-expanded", "false");
  heading.textContent = "";
  heading.appendChild(button);

  function render() {
    var n = box.querySelectorAll(".filter-tag.filter-selected").length;
    button.innerHTML = '<span class="filters-label"></span>' +
      (n ? '<span class="filters-count">' + n + " selected</span>" : "");
    button.firstChild.textContent = label;
  }

  button.addEventListener("click", function () {
    var open = box.classList.toggle("is-open");
    button.setAttribute("aria-expanded", open ? "true" : "false");
  });
  // theme.js toggles .filter-selected on click; re-render after it has run
  box.addEventListener("click", function (e) {
    if (e.target.closest(".filter-tag")) setTimeout(render, 0);
  });
  render();
})();

// Navigation: the theme marks a dropdown parent active only when the URL contains the
// parent's own link, so "Research" lit up on Projects but not on Tools. Mark the parent
// (and the matching entry) from the dropdown entries instead.
(function () {
  function norm(path) { return path.replace(/\/+$/, "") || "/"; }
  var here = norm(location.pathname);
  document.querySelectorAll(".navbar-item.has-dropdown").forEach(function (group) {
    var parent = group.querySelector(".navbar-link");
    var match = false;
    group.querySelectorAll(".navbar-dropdown a.navbar-item").forEach(function (a) {
      var on = norm(new URL(a.href, location.href).pathname) === here;
      a.classList.toggle("is-active", on);
      match = match || on;
    });
    if (parent) parent.classList.toggle("is-active", match);
  });
})();

// Publications page: group the topic filter into areas and topics (the kinds in
// _data/tags.yml, read from the generated /assets/json/research-graph.json), and when
// tags are selected show a banner that connects the selection to the homepage research
// graph: the number of publications, the other tags on those publications ("related"),
// a link to the tag on the graph (/?topic=<tag>#d3jsGraph) and a way to clear the
// filter. The URL is kept in sync with the selection (?topics=A|B), so a filtered view
// can be shared.
(function () {
  var box = document.querySelector(".filters");
  if (!box || !document.querySelector("ul.publications")) return;

  var banner = document.createElement("div");
  banner.className = "topic-banner";
  banner.hidden = true;
  box.parentNode.appendChild(banner);

  function chip(id) { return box.querySelector('.filter-tag[data-id-tag="' + id + '"]'); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s; return d.innerHTML; }
  function visible() {
    return Array.prototype.filter.call(document.querySelectorAll("ul.publications > li[data-tags]"),
      function (li) { return li.style.display !== "none"; });
  }

  fetch("/assets/json/research-graph.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (data) {
    var groups = [["Areas", ["application", "research"]], ["Topics", ["technique"]]];
    groups.forEach(function (g) {
      var label = document.createElement("div");
      label.className = "filters-group";
      label.textContent = g[0];
      var first = true;
      data.tags.forEach(function (t) {
        var c = chip(t.id);
        if (!c || g[1].indexOf(t.kind) < 0) return;
        if (first) { box.appendChild(label); first = false; }
        c.classList.add("tag-kind-" + t.kind);
        box.appendChild(c);
      });
    });
  }).catch(function () {});

  function render() {
    var sel = Array.prototype.slice.call(box.querySelectorAll(".filter-tag.filter-selected"));
    var ids = sel.map(function (e) { return e.getAttribute("data-id-tag"); });
    history.replaceState(null, "", ids.length ? "?topics=" + ids.join("|") : location.pathname);
    if (!ids.length) { banner.hidden = true; return; }

    var shown = visible();
    var names = sel.map(function (e) { return esc(e.textContent.trim()); }).join(" + ");
    var html = '<div class="topic-banner-main">' +
      '<span class="topic-banner-title">' + names + "</span>" +
      '<span class="topic-banner-count">' + shown.length + " publication" + (shown.length === 1 ? "" : "s") + "</span>" +
      (ids.length === 1 ? '<a class="topic-banner-map" href="/?topic=' + encodeURIComponent(ids[0]) + '#d3jsGraph">See it on the research map</a>' : "") +
      '<button type="button" class="topic-banner-clear">Show all publications</button>' +
      "</div>";

    // other tags on the shown publications, most frequent first
    var freq = {};
    shown.forEach(function (li) {
      li.getAttribute("data-tags").split("|").forEach(function (t) {
        if (t && ids.indexOf(t) < 0 && chip(t)) freq[t] = (freq[t] || 0) + 1;
      });
    });
    var rel = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; });
    if (rel.length) {
      html += '<div class="topic-banner-related"><span>Also in these publications</span>' + rel.map(function (t) {
        var c = chip(t);
        return '<a class="tag ' + Array.prototype.filter.call(c.classList, function (k) { return k.indexOf("tag-kind-") === 0; }).join(" ") +
          '" href="?topics=' + encodeURIComponent(ids.concat(t).join("|")) + '" style="background-color:' + c.style.backgroundColor + '" title="Narrow to publications that are also on this">' +
          esc(c.textContent.trim()) + " <small>" + freq[t] + "</small></a>";
      }).join("") + "</div>";
    }
    banner.innerHTML = html;
    banner.hidden = false;
    banner.querySelector(".topic-banner-clear").addEventListener("click", function () {
      sel.forEach(function (e) { e.click(); });
    });
  }

  box.addEventListener("click", function (e) {
    if (e.target.closest(".filter-tag")) setTimeout(render, 0);
  });
  render();
})();
