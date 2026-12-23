/* Shared behaviour: theme toggle, mobile nav, list filters. No dependencies. */
(function () {
  "use strict";
  var root = document.documentElement;

  function currentTheme() {
    if (root.dataset.theme) return root.dataset.theme;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  var themeBtn = document.querySelector(".theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("pkl-theme", next); } catch (e) {}
    });
  }

  var navBtn = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (navBtn && nav) {
    navBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      navBtn.setAttribute("aria-expanded", String(open));
    });
  }

  /* Notes menu on a source page: highlight the note being read; collapse to a bar on phones. */
  function wireNotesMenu() {
    var toc = document.querySelector(".toc");
    if (!toc) return;
    var details = toc.querySelector("details");
    var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
    var wide = window.matchMedia("(min-width: 900px)");
    var clicked = null; // the note just chosen stays highlighted until the reader scrolls
    var current = null;

    function fit() { details.open = wide.matches; }
    function noteOf(link) { return document.getElementById(link.getAttribute("href").slice(1)); }
    function mark(link) {
      if (link === current) return;
      if (current) current.removeAttribute("aria-current");
      current = link;
      if (!link) return;
      link.setAttribute("aria-current", "true");
      if (wide.matches) { // keep the highlighted entry visible when the menu itself scrolls
        var box = toc.getBoundingClientRect(), r = link.getBoundingClientRect();
        if (r.top < box.top) toc.scrollTop -= box.top - r.top + 8;
        else if (r.bottom > box.bottom) toc.scrollTop += r.bottom - box.bottom + 8;
      }
    }
    function update() {
      if (clicked) return mark(clicked);
      var found = null;
      links.forEach(function (l) {
        if (noteOf(l).getBoundingClientRect().top <= 160) found = l;
      });
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 2) {
        found = links[links.length - 1];
      }
      mark(found);
    }

    links.forEach(function (l) {
      l.addEventListener("click", function () { clicked = l; fit(); mark(l); });
    });
    ["wheel", "touchmove", "keydown", "pointerdown"].forEach(function (type) {
      window.addEventListener(type, function () { clicked = null; }, { passive: true });
    });
    document.addEventListener("click", function (e) {
      if (!wide.matches && !toc.contains(e.target)) details.open = false;
    });
    window.addEventListener("scroll", update, { passive: true });
    wide.addEventListener("change", function () { fit(); update(); });
    fit();
    update();
  }
  wireNotesMenu();

  function wireFilter(inputId, emptyId) {
    var input = document.getElementById(inputId);
    if (!input) return;
    var items = document.querySelectorAll(".filter-item");
    var empty = document.getElementById(emptyId);
    input.addEventListener("input", function () {
      var terms = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      var shown = 0;
      items.forEach(function (el) {
        var hay = el.getAttribute("data-filter") || "";
        var ok = terms.every(function (t) { return hay.indexOf(t) !== -1; });
        el.hidden = !ok;
        if (ok) shown++;
      });
      if (empty) empty.hidden = shown !== 0;
    });
  }
  wireFilter("book-filter", "book-empty");
  wireFilter("concept-filter", "concept-empty");
})();
