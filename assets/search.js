/* Client-side full-text search over window.PKL_SEARCH_INDEX (built by `pkl build`). */
(function () {
  "use strict";
  var docs = window.PKL_SEARCH_INDEX || [];
  var form = document.getElementById("search-form");
  var input = document.getElementById("search-input");
  var list = document.getElementById("search-results");
  var status = document.getElementById("search-status");

  function norm(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  function esc(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var prepared = docs.map(function (d) {
    return { d: d, title: norm(d.title), text: norm(d.text) };
  });

  function snippet(text, term) {
    var i = norm(text).indexOf(term);
    if (i < 0) return esc(text.slice(0, 160)) + (text.length > 160 ? "…" : "");
    var start = Math.max(0, i - 60), end = Math.min(text.length, i + term.length + 100);
    var before = esc(text.slice(start, i));
    var hit = esc(text.slice(i, i + term.length));
    var after = esc(text.slice(i + term.length, end));
    return (start > 0 ? "…" : "") + before + "<mark>" + hit + "</mark>" + after + (end < text.length ? "…" : "");
  }

  function run(q) {
    var terms = norm(q).split(/\s+/).filter(Boolean);
    list.innerHTML = "";
    if (!terms.length) { status.textContent = docs.length + " items indexed."; return; }
    var hits = [];
    prepared.forEach(function (p) {
      var score = 0;
      for (var k = 0; k < terms.length; k++) {
        var t = terms[k];
        var inTitle = p.title.indexOf(t) !== -1;
        var inText = p.text.indexOf(t) !== -1;
        if (!inTitle && !inText) return;
        score += (inTitle ? 5 : 0) + (inText ? 1 : 0);
      }
      if (p.d.type === "note") score += 0.5;
      hits.push({ p: p, score: score });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    status.textContent = hits.length + " result" + (hits.length === 1 ? "" : "s") + " for “" + q + "”";
    hits.forEach(function (h) {
      var d = h.p.d;
      var li = document.createElement("li");
      li.innerHTML =
        '<span class="type">' + esc(d.type) + "</span>" +
        '<a href="' + esc(d.url) + '">' + esc(d.title) + "</a>" +
        '<div class="muted">' + esc(d.subtitle || "") + "</div>" +
        '<p class="snippet">' + snippet(d.text, terms[0]) + "</p>";
      list.appendChild(li);
    });
  }

  var params = new URLSearchParams(location.search);
  var initial = params.get("q") || "";
  input.value = initial;
  run(initial);
  input.addEventListener("input", function () { run(input.value); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    history.replaceState(null, "", "?q=" + encodeURIComponent(input.value));
    run(input.value);
  });
})();
