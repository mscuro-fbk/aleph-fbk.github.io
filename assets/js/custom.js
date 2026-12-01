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
