/* Figure 4, drawn as an animated SVG: EB-ALFRED, Qwen3.5-4B, InSync vs GRPO checkpoints (every 10 RL steps).
 * Data: the paper's figure source, InSync-arXiv/figs/src/qwen_training_curves.csv (sr, ash_a) and
 * training_step_flops_series.json (cumulative training compute = 12 * N * tokens per step, N = 4.327e9).
 * Arrows as in plot_training_step_flops.py: from GRPO's best evaluated checkpoint to the first InSync checkpoint
 * that beats it, labelled with the ratio of RL steps or FLOPs (3.33, 3.89, 3.75, 4.47).
 * Progressive enhancement: the static image stays in the page and is hidden only once the chart is built. */
(function () {
  "use strict";
  var frame = document.getElementById("fig4");
  if (!frame || !document.createElementNS) return;

  // [step, cumulative 1e18 FLOPs, success %, inconsistency]
  var INSYNC = [[0, 0, 63.33, 12.57], [10, 0.463, 69.67, 8.78], [20, 0.9014, 71, 8.32], [30, 1.3019, 73, 7.7],
    [40, 1.7573, 74, 5.35], [50, 2.22, 74.67, 4.64], [60, 2.7549, 74.67, 4.88], [70, 3.2285, 77.33, 3.82],
    [80, 3.7055, 78, 4.01], [90, 4.1192, 78, 3.2], [100, 4.5495, 80, 3.43], [110, 4.9736, 79.67, 3.8],
    [120, 5.3764, 78.33, 3.75], [130, 5.8646, 83.67, 2.18], [140, 6.4267, 79.67, 2.25], [150, 6.9926, 77.67, 2.1]];
  var GRPO = [[0, 0, 63.33, 12.57], [10, 0.4326, 67.33, 12.16], [20, 0.9153, 67, 12.13], [30, 1.3805, 63.67, 12.2],
    [40, 1.8824, 61.33, 12.68], [50, 2.3774, 61, 12.09], [60, 2.9025, 60.67, 12.3], [70, 3.46, 63.67, 10.95],
    [80, 4.0581, 64.67, 11.65], [90, 4.5322, 63, 11.33], [100, 5.0698, 72.67, 8.03], [110, 5.7381, 70, 9.87],
    [120, 6.2395, 71, 9.78], [130, 6.7921, 67, 11.31], [140, 7.3261, 72, 9.04], [150, 7.8582, 67.67, 7.23]];
  var C = { insync: "#E66B2E", insyncDk: "#A93D0C", grpo: "#8A7565", ink: "#3A2A22", muted: "#745344", grid: "#EFE6DF" };
  var ROWS = [
    { col: 2, title: "Success (%) ↑", lim: [55, 90], ticks: [60, 70, 80, 90], better: 1, fmt: function (v) { return v.toFixed(1) + "%"; } },
    { col: 3, title: "Inconsistency (%) ↓", lim: [0, 14.5], ticks: [0, 5, 10], better: -1, fmt: function (v) { return v.toFixed(2) + "%"; } }];
  var COLS = [
    { col: 0, title: "RL steps", lim: [0, 150], ticks: [0, 50, 100, 150], unit: "steps", fmt: function (v) { return "step " + v; } },
    { col: 1, title: "Training compute (10¹⁸ FLOPs)", lim: [0, 8.2], ticks: [0, 2, 4, 6, 8], unit: "FLOPs", fmt: function (v) { return v.toFixed(2) + "×10¹⁸ FLOPs"; } }];
  var NS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var played = false, holder = null, lastW = 0, DRAW = 1700;

  function el(name, attrs, parent, text) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  // GRPO's best checkpoint and the first InSync checkpoint that beats it (step 0, the shared SFT start, excluded)
  function arrowFor(row) {
    var b = row.better, g = GRPO.slice(1), best = g[0];
    g.forEach(function (p) { if (p[row.col] * b > best[row.col] * b) best = p; });
    var first = INSYNC.slice(1).filter(function (p) { return p[row.col] * b > best[row.col] * b; })[0];
    return { best: best, first: first };
  }

  // animate: play the chart in; wait: keep the curves, arrows and labels hidden until the figure scrolls into view
  function build(animate, wait) {
    var W = Math.round(frame.clientWidth - 2 * parseFloat(getComputedStyle(frame).paddingLeft || 0));
    if (W < 200) return;
    lastW = W;
    var stacked = W < 620, fs = stacked ? 12 : 13;
    var panels = [];
    ROWS.forEach(function (r, i) { COLS.forEach(function (c, j) { panels.push({ r: r, c: c, i: i, j: j }); }); });
    var m = { l: 54, r: 16, t: 12, b: 44 }, legendH = 36, gapX = stacked ? 0 : 34, gapY = 18;
    var pw = stacked ? W : (W - gapX) / 2, ph = stacked ? 240 : Math.round(Math.min(300, Math.max(190, pw * 0.52)));
    var H = legendH + (stacked ? 4 : 2) * (ph + gapY);
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, class: "fig4-svg", role: "img",
      "aria-label": frame.querySelector("img") ? frame.querySelector("img").getAttribute("alt") : "Figure 4" });
    // legend
    var lg = el("g", { transform: "translate(" + W / 2 + "," + 18 + ")", class: "fig4-legend" }, svg);
    [[C.insync, "InSync", -110, "circle"], [C.grpo, "GRPO", 30, "tri"]].forEach(function (L) {
      el("line", { x1: L[2], x2: L[2] + 34, y1: 0, y2: 0, stroke: L[0], "stroke-width": 2.6 }, lg);
      marker(lg, L[3], L[2] + 17, 0, L[0], L[0] === C.insync ? C.insyncDk : C.grpo, 4.2);
      el("text", { x: L[2] + 44, y: 5, fill: L[0] === C.insync ? C.insyncDk : C.ink, "font-size": fs + 3,
        "font-weight": L[1] === "InSync" ? 600 : 500 }, lg, L[1]);
    });
    var anim = [];   // [element, kind, delay ms]
    panels.forEach(function (P, k) {
      var px = stacked ? 0 : P.j * (pw + gapX), py = legendH + (stacked ? k : P.i) * (ph + gapY);
      var g = el("g", { transform: "translate(" + px + "," + py + ")" }, svg);
      var iw = pw - m.l - m.r, ih = ph - m.t - m.b;
      var X = function (v) { return m.l + (v - P.c.lim[0]) / (P.c.lim[1] - P.c.lim[0]) * iw; };
      var Y = function (v) { return m.t + (1 - (v - P.r.lim[0]) / (P.r.lim[1] - P.r.lim[0])) * ih; };
      P.r.ticks.forEach(function (t) {
        el("line", { x1: m.l, x2: m.l + iw, y1: Y(t), y2: Y(t), stroke: C.grid, "stroke-width": 1 }, g);
        el("text", { x: m.l - 8, y: Y(t) + 4, "text-anchor": "end", fill: C.muted, "font-size": fs }, g, t);
      });
      P.c.ticks.forEach(function (t) {
        el("line", { x1: X(t), x2: X(t), y1: m.t + ih, y2: m.t + ih + 5, stroke: C.muted, "stroke-width": 1 }, g);
        el("text", { x: X(t), y: m.t + ih + 19, "text-anchor": "middle", fill: C.muted, "font-size": fs }, g, t);
      });
      el("line", { x1: m.l, x2: m.l, y1: m.t, y2: m.t + ih, stroke: C.muted, "stroke-width": 1 }, g);
      el("line", { x1: m.l, x2: m.l + iw, y1: m.t + ih, y2: m.t + ih, stroke: C.muted, "stroke-width": 1 }, g);
      el("text", { x: m.l + iw / 2, y: ph - 6, "text-anchor": "middle", fill: C.ink, "font-size": fs + 1 }, g, P.c.title);
      if (P.j === 0 || stacked) el("text", { transform: "translate(14," + (m.t + ih / 2) + ") rotate(-90)", "text-anchor": "middle",
        fill: C.ink, "font-size": fs + 1 }, g, P.r.title);
      // the two curves, GRPO below InSync
      [[GRPO, C.grpo, C.grpo, "tri", "GRPO"], [INSYNC, C.insync, C.insyncDk, "circle", "InSync"]].forEach(function (S) {
        var pts = S[0].map(function (p) { return [X(p[P.c.col]), Y(p[P.r.col])]; });
        var line = el("polyline", { points: pts.map(function (q) { return q.join(","); }).join(" "), fill: "none",
          stroke: S[1], "stroke-width": 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
        anim.push([line, "draw", k * 120, DRAW]);
        var cumLen = [0];
        for (var q = 1; q < pts.length; q++) cumLen.push(cumLen[q - 1] + Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]));
        S[0].forEach(function (p, n) {
          var mk = marker(g, S[3], pts[n][0], pts[n][1], S[1], S[2], 3.6);
          anim.push([mk, "pop", k * 120 + DRAW * cumLen[n] / cumLen[cumLen.length - 1] - 60]);
          var hit = el("circle", { cx: pts[n][0], cy: pts[n][1], r: 9, fill: "transparent", class: "fig4-hit" }, g);
          el("title", {}, hit, S[4] + ", " + P.c.fmt(p[P.c.col]) + ": " + P.r.fmt(p[P.r.col]));
        });
      });
      // efficiency arrow, from GRPO's best back to InSync's first better checkpoint, and its label
      var a = arrowFor(P.r), xg = X(a.best[P.c.col]), xs = X(a.first[P.c.col]), yl = Y(a.best[P.r.col]);
      var ratio = a.best[P.c.col] / a.first[P.c.col];
      var ring = el("circle", { cx: xg, cy: yl, r: 8, fill: "none", stroke: C.ink, "stroke-width": 1.4 }, g);
      anim.push([ring, "pop", DRAW + 150 + k * 120]);
      // the shaft grows from GRPO's point to InSync's; the head appears when it arrives
      var x0 = xg - 10, x1 = xs + 11;
      var shaft = el("line", { x1: x0, y1: yl, x2: x1 + 6, y2: yl, stroke: C.ink, "stroke-width": 1.6 }, g);
      anim.push([shaft, "draw", DRAW + 450 + k * 120, 700]);
      var tip = el("path", { d: "M" + (x1 - 2) + "," + yl + " l9,-5 l0,10 z", fill: C.ink }, g);
      anim.push([tip, "pop", DRAW + 1100 + k * 120]);
      // label under the arrow, between the arrow and the InSync curve, as in the paper
      var lab = el("text", { x: (xs + xg) / 2, y: yl + 23, "text-anchor": "middle",
        fill: C.insyncDk, "font-size": fs + 2, "font-weight": 700, class: "fig4-label" }, g,
        ratio.toFixed(1) + "× fewer " + P.c.unit);
      anim.push([lab, "pop", DRAW + 1200 + k * 120]);
    });

    anim.forEach(function (A) { A[0].setAttribute("class", ((A[0].getAttribute("class") || "") + " fig4-a").trim()); });
    var box = document.createElement("div");
    box.className = "fig4-chart" + (wait ? " fig4-wait" : "");
    box.appendChild(svg);
    if (holder) frame.replaceChild(box, holder); else frame.appendChild(box);
    holder = box;
    var img = frame.querySelector("a");
    if (img) img.hidden = true;

    // Web Animations with explicit keyframes: the start state holds during the delay ("backwards") and the element's
    // own, final style applies afterwards, so nothing depends on style-commit timing
    if (animate) anim.forEach(function (A) {
      var e = A[0];
      if (!e.animate) return;
      if (A[1] === "draw") {
        var len = e.getTotalLength ? e.getTotalLength() : 0;
        e.style.strokeDasharray = len + " " + len;
        var an = e.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
          { duration: A[3], delay: A[2], easing: A[3] === DRAW ? "linear" : "cubic-bezier(.4,0,.2,1)", fill: "backwards" });
        an.onfinish = function () { e.style.strokeDasharray = ""; };
      } else {
        e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: Math.max(0, A[2]), easing: "ease-out", fill: "backwards" });
      }
    });
  }

  function marker(g, kind, x, y, fill, edge, r) {
    if (kind === "circle") return el("circle", { cx: x, cy: y, r: r, fill: fill, stroke: edge, "stroke-width": 1.2 }, g);
    var h = r * 1.25;
    return el("path", { d: "M" + x + "," + (y - h) + " L" + (x + h) + "," + (y + h * 0.75) + " L" + (x - h) + "," + (y + h * 0.75) + " z",
      fill: fill, stroke: edge, "stroke-width": 1.2 }, g);
  }

  try {
    var willPlay = !reduce && "IntersectionObserver" in window && !!Element.prototype.animate;
    build(false, willPlay);
    if (willPlay) {
      // draw the chart from empty the first time a third of it is on screen
      var io = new IntersectionObserver(function (es) {
        if (played || !es[0].isIntersecting) return;
        played = true; io.disconnect(); build(true);
      }, { threshold: 0.35 });
      io.observe(frame);
    } else played = true;
    var t;
    window.addEventListener("resize", function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var W = frame.clientWidth - 2 * parseFloat(getComputedStyle(frame).paddingLeft || 0);
        if (Math.abs(W - lastW) > 8) build(false, !played);
      }, 150);
    });
  } catch (e) {
    var a = frame.querySelector("a"); if (a) a.hidden = false;
    if (holder && holder.parentNode) holder.parentNode.removeChild(holder);
  }
})();
