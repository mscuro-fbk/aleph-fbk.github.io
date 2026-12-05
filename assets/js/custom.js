// Site-level script. The theme ships an empty /assets/js/custom.js and loads it after
// its own theme.js (theme _includes/footer-scripts.html), so the page is parsed and the
// theme's topic filter is already initialised (including any ?topics= URL parameter)
// when this runs. Styles for everything here are in assets/css/custom.css.
//
//   1. Navigation: highlight the menu entry of the current page
//   2. Publications page: year headings, filter toggle, Areas/Topics groups, and the
//      selected-topic banner
// The homepage research graph is in assets/js/d3Graph.js.


// ===== 1. Navigation =====
// The theme marks a dropdown parent active only when the URL contains the parent's own
// link, so "Research" lit up on Projects but not on Tools. Mark the parent (and the
// matching entry) from the dropdown entries instead.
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


// ===== 2. Publications page =====
// The theme's filter (theme.js) shows and hides the publications and toggles
// .filter-selected on the chips; each part below reacts to that.

// Year headings: theme.js rewrites #number-publications-YEAR after each filter change;
// hide the years that have no publication matching the selected topics.
(function () {
  document.querySelectorAll("h1.year [id^='number-publications-']").forEach(function (count) {
    var header = count.closest("h1");
    var update = function () { header.style.display = count.textContent.trim() === "0" ? "none" : ""; };
    new MutationObserver(update).observe(count, { childList: true, characterData: true, subtree: true });
    update();
  });
})();

// Filter box: the "Filter by Topic" heading becomes a toggle showing how many topics are
// selected (collapsed on small screens); the chips are grouped into Areas and Topics; and
// a banner under the box connects the selection to the homepage research graph: the
// number of publications, the other tags on those publications ("related"), a link to
// the tag on the graph (/?topic=<tag>#d3jsGraph) and a way to clear the filter. The URL
// is kept in sync with the selection (?topics=A|B), so a filtered view can be shared.
(function () {
  var box = document.querySelector(".filters");
  var heading = box && box.querySelector("h2");
  if (!heading) return;
  var hasList = !!document.querySelector("ul.publications");

  function chip(id) { return box.querySelector('.filter-tag[data-id-tag="' + id + '"]'); }
  function selected() { return Array.prototype.slice.call(box.querySelectorAll(".filter-tag.filter-selected")); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s; return d.innerHTML; }

  // --- Toggle heading
  var label = heading.textContent.trim();
  var toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "filters-toggle";
  toggle.setAttribute("aria-expanded", "false");
  heading.textContent = "";
  heading.appendChild(toggle);
  toggle.addEventListener("click", function () {
    var open = box.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  function renderToggle() {
    var n = selected().length;
    toggle.innerHTML = '<span class="filters-label"></span>' +
      (n ? '<span class="filters-count">' + n + " selected</span>" : "");
    toggle.firstChild.textContent = label;
  }

  // --- Areas / Topics groups (the tag kinds in _data/tags.yml, read from the generated
  // /assets/json/research-graph.json), and which tags have a node on the research graph
  // (the rule of onGraph() in assets/js/d3Graph.js: areas with a publication, topics
  // with at least minTopicPapers), for the banner's map link
  var onMap = {};
  if (hasList) {
    fetch("/assets/json/research-graph.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (data) {
      var count = {};
      data.publications.forEach(function (tags) { tags.forEach(function (t) { count[t] = (count[t] || 0) + 1; }); });
      data.tags.forEach(function (t) {
        var min = t.kind === "technique" ? (data.minTopicPapers || 1) : 1;
        onMap[t.id] = (count[t.id] || 0) >= min;
      });
      render();

      var groups = [["Areas", ["application", "research"]], ["Topics", ["technique"]]];
      groups.forEach(function (g) {
        var groupLabel = document.createElement("div");
        groupLabel.className = "filters-group";
        groupLabel.textContent = g[0];
        var first = true;
        data.tags.forEach(function (t) {
          var c = chip(t.id);
          if (!c || g[1].indexOf(t.kind) < 0) return;
          if (first) { box.appendChild(groupLabel); first = false; }
          c.classList.add("tag-kind-" + t.kind);
          box.appendChild(c);
        });
      });
    }).catch(function () {});
  }

  // --- Selected-topic banner
  var banner = null;
  if (hasList) {
    banner = document.createElement("div");
    banner.className = "topic-banner";
    banner.hidden = true;
    box.parentNode.appendChild(banner);
  }

  function visible() {
    return Array.prototype.filter.call(document.querySelectorAll("ul.publications > li[data-tags]"),
      function (li) { return li.style.display !== "none"; });
  }

  function renderBanner() {
    var sel = selected();
    var ids = sel.map(function (e) { return e.getAttribute("data-id-tag"); });
    history.replaceState(null, "", ids.length ? "?topics=" + ids.join("|") : location.pathname);
    if (!ids.length) { banner.hidden = true; return; }

    var shown = visible();
    var names = sel.map(function (e) { return esc(e.textContent.trim()); }).join(" + ");
    var html = '<div class="topic-banner-main">' +
      '<span class="topic-banner-title">' + names + "</span>" +
      '<span class="topic-banner-count">' + shown.length + " publication" + (shown.length === 1 ? "" : "s") + "</span>" +
      (ids.length === 1 && onMap[ids[0]] ? '<a class="topic-banner-map" href="/?topic=' + encodeURIComponent(ids[0]) + '#d3jsGraph">See it on the research map</a>' : "") +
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

  // --- Re-render after each chip click (theme.js toggles .filter-selected in its own
  // click handler, so wait for it to run)
  function render() {
    renderToggle();
    if (banner) renderBanner();
  }
  box.addEventListener("click", function (e) {
    if (e.target.closest(".filter-tag")) setTimeout(render, 0);
  });
  render();
})();
