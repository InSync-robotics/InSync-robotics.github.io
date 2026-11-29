/* InSync project page: contents menu, charts, hero illustration, small conveniences.
 * Plain JavaScript, no dependencies. All numbers come from static/js/data.js.
 *
 * The parts are independent: the contents menu, the paper link and the BibTeX button run first
 * and do not need data.js; a failure in one part does not stop the others.
 */
(function () {
  "use strict";

  var D = window.INSYNC || null;
  var SVG_NS = "http://www.w3.org/2000/svg";
  var KEYS = ["base", "grpo", "gigpo", "insync"];
  var INK = "#1B1A17", INK_SOFT = "#4A463F", MUTED = "#6E6960", RULE = "#E3E0D7", RULE_STRONG = "#CFCABE", SURFACE = "#FBFAF7";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function part(fn) {
    try { fn(); } catch (err) { if (window.console) console.error(err); }
  }

  function el(tag, attrs, kids) {
    var node = document.createElement(tag), k;
    for (k in attrs || {}) {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "html") node.innerHTML = attrs[k];
      else node.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function svgEl(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag), k;
    for (k in attrs || {}) node.setAttribute(k, attrs[k]);
    if (text != null) node.textContent = text;
    return node;
  }

  function empty(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function esc(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* data.js writes the policy name as "π0.5"; on the page the 0.5 is a subscript. */
  function piHTML(str) { return esc(str).replace(/π0\.5/g, "π<sub>0.5</sub>"); }

  /* The same for SVG text: segs = [{ t: "π0.5 alone ", fill: ... }, { t: "17.8", fill: ..., weight: 500 }]. */
  function piSpans(textNode, segs) {
    var drop = 2.6, owed = 0;
    function add(str, seg, more) {
      var a = more || {};
      if (seg.fill) a.fill = seg.fill;
      if (seg.weight) a["font-weight"] = seg.weight;
      if (owed) { a.dy = owed; owed = 0; }
      textNode.appendChild(svgEl("tspan", a, str));
    }
    segs.forEach(function (seg) {
      seg.t.split("π0.5").forEach(function (bit, i) {
        if (i > 0) {
          add("π", seg);
          owed += drop;
          add("0.5", seg, { "font-size": "0.72em" });
          owed -= drop;
        }
        if (bit) add(bit, seg);
      });
    });
  }

  /* Call draw(width) now, whenever the host's width changes, and once more when the web fonts arrive. */
  var redraws = [];
  function fit(host, draw) {
    var seen = -1, waiting = false;
    function check(force) {
      waiting = false;
      if (!host.isConnected) return;
      var w = Math.floor(host.getBoundingClientRect().width);
      if (w > 0 && (force === true || w !== seen)) { seen = w; draw(w); }
    }
    check();
    redraws.push(function () { check(true); });
    if ("ResizeObserver" in window) {
      new ResizeObserver(function () { if (!waiting) { waiting = true; requestAnimationFrame(check); } }).observe(host);
    } else {
      window.addEventListener("resize", check);
    }
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { redraws.forEach(function (again) { part(again); }); });
  }

  /* ============================================================== contents */

  part(function () {
    var side = $("#toc"), menu = $("#contents-menu");
    if (!side) return;

    /* Phones and tablets get the same list in a drop-down. */
    if (menu) {
      $("nav", menu).appendChild($("ol", side).cloneNode(true));
      menu.hidden = false;
      var shut = function () { menu.removeAttribute("open"); };
      $$("a", menu).forEach(function (a) { a.addEventListener("click", shut); });
      document.addEventListener("pointerdown", function (ev) {
        if (menu.open && !menu.contains(ev.target)) shut();
      });
      document.addEventListener("keydown", function (ev) {
        if (menu.open && ev.key === "Escape") { shut(); $("summary", menu).focus(); }
      });
    }

    /* Current section: the last stop whose top has passed a line 22% down the viewport.
     * An IntersectionObserver over the stops says when to look; nothing runs on scroll. */
    var stops = [];
    $$("a", side).forEach(function (a) {
      var id = a.hash.slice(1), target = document.getElementById(id);
      if (!target) return;
      var twins = [a];
      if (menu) $$("a", menu).forEach(function (b) { if (b.hash === a.hash) twins.push(b); });
      stops.push({ target: target, links: twins });
    });
    if (!stops.length) return;

    var BAND = 0.22, current = null, atEnd = false;
    function locate() {
      var line = window.innerHeight * BAND, here = stops[0], i;
      for (i = 1; i < stops.length; i++) {
        if (stops[i].target.getBoundingClientRect().top < line) here = stops[i];
      }
      if (atEnd) here = stops[stops.length - 1];
      if (here === current) return;
      if (current) current.links.forEach(function (a) { a.removeAttribute("aria-current"); });
      here.links.forEach(function (a) { a.setAttribute("aria-current", "true"); });
      current = here;
    }

    if ("IntersectionObserver" in window) {
      var watch = new IntersectionObserver(locate, { rootMargin: "0px 0px -" + Math.round((1 - BAND) * 100) + "% 0px", threshold: [0, 1] });
      stops.forEach(function (st) { watch.observe(st.target); });
      var footer = $(".site-footer");
      if (footer) {
        new IntersectionObserver(function (entries) {
          atEnd = entries[entries.length - 1].isIntersecting;
          locate();
        }, { threshold: 0.9 }).observe(footer);
      }
    }
    locate();
  });

  /* ==================================================== paper link, BibTeX */

  part(function () {
    var paper = $("#paper-link");
    if (paper && paper.getAttribute("href")) $$("[data-paper-link]").forEach(function (a) { a.setAttribute("href", paper.getAttribute("href")); });
  });

  part(function () {
    var btn = $("#copy-bib"), pre = $("#bib-text");
    if (!btn || !pre) return;
    var word = $("span", btn);
    function say(ok) {
      word.textContent = ok ? "Copied" : "Press Ctrl+C";
      setTimeout(function () { word.textContent = "Copy"; }, 1800);
    }
    function bySelection() {
      var range = document.createRange(), sel = window.getSelection(), ok = false;
      range.selectNodeContents(pre);
      sel.removeAllRanges(); sel.addRange(range);
      try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
      if (ok) sel.removeAllRanges();
      say(ok);
    }
    btn.addEventListener("click", function () {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(pre.textContent).then(function () { say(true); }, bySelection);
      } else bySelection();
    });
  });

  /* Everything below draws from data.js. */
  if (!D) return;

  /* ================================================================ charts */

  var tipEl = $("#chart-tip");
  function showTip(target, html) {
    if (!tipEl) return;
    var box = target.getBoundingClientRect();
    tipEl.innerHTML = html;
    tipEl.style.setProperty("--tip-x", clamp(box.left + box.width / 2, 90, window.innerWidth - 90) + "px");
    tipEl.style.setProperty("--tip-y", (box.top < 44 ? 44 : box.top) + "px");
    tipEl.classList.add("show");
  }
  function hideTip() { if (tipEl) tipEl.classList.remove("show"); }

  var M_LEFT = 32;          /* room for the y-axis numbers */
  var CHAR = 6.65;          /* advance of one 11px monospace character */
  var WRAP_AT = 10;         /* longest line of a wrapped reference label, in characters */

  /* A bar with a rounded data end and a square foot on the baseline. */
  function barPath(x, y, w, hgt) {
    var r = Math.min(4, w / 2, hgt);
    return "M" + x + "," + (y + hgt) + "V" + (y + r) + "Q" + x + "," + y + " " + (x + r) + "," + y +
           "H" + (x + w - r) + "Q" + (x + w) + "," + y + " " + (x + w) + "," + (y + r) + "V" + (y + hgt) + "Z";
  }

  function countBars(panel) {
    var n = 0;
    panel.groups.forEach(function (g) { KEYS.forEach(function (k) { if (g.bars[k] != null) n++; }); });
    return n;
  }

  function pitchIn(panel, plotW) {
    var G = panel.groups.length;
    return (plotW - 16 - (G - 1) * (G > 1 ? 30 : 0)) / countBars(panel);
  }

  /* The words of a reference label, on one line or packed into short lines. The value is the last word. */
  function refLines(ref, wrap) {
    var words = ref.label.split(" ").map(function (w) { return { t: w, value: false }; });
    words.push({ t: ref.value.toFixed(1), value: true });
    if (!wrap) return [words];
    var lines = [[]], len = 0;
    words.forEach(function (w) {
      if (len && len + 1 + w.t.length > WRAP_AT) { lines.push([]); len = 0; }
      lines[lines.length - 1].push(w);
      len += (len ? 1 : 0) + w.t.length;
    });
    return lines;
  }

  /* Width of the right gutter that holds the reference labels. When one-line labels would squeeze
   * the bars (phones, narrow columns), the labels wrap and the gutter shrinks. */
  function gutterFor(panel, W) {
    var refs = panel.refs || [];
    if (!refs.length) return { width: 8, wrap: false };
    function need(wrap) {
      var chars = 0;
      refs.forEach(function (r) {
        refLines(r, wrap).forEach(function (line) {
          chars = Math.max(chars, line.map(function (w) { return w.t; }).join(" ").length);
        });
      });
      return Math.ceil(chars * CHAR) + 14;
    }
    var wrap = pitchIn(panel, W - M_LEFT - need(false)) < 46;
    return { width: need(wrap), wrap: wrap };
  }

  function drawPanel(svg, panel, W, mR, wrap) {
    empty(svg);

    var groups = panel.groups, G = groups.length;
    var mL = M_LEFT, mT = 18, plotH = panel.plotH || 190;
    var plotW = W - mL - mR;
    var gap = G > 1 ? 30 : 0;
    var pitch = clamp(pitchIn(panel, plotW), 20, 56);
    var barW = clamp(pitch * 0.6, 12, 30);
    var named = pitch >= 38;                         /* room for a name under every bar */
    var nameSize = pitch >= 46 ? 12 : 11, valSize = pitch >= 36 ? 11 : 10;
    var nameRow = named ? 20 : 0, groupRow = G > 1 ? 21 : 0;
    var H = mT + plotH + 6 + nameRow + groupRow + 4;
    var floor = mT + plotH;
    function Y(v) { return floor - (v / panel.max) * plotH; }

    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);

    /* grid and y-axis numbers */
    panel.ticks.forEach(function (t) {
      svg.appendChild(svgEl("line", { x1: mL, x2: mL + plotW, y1: Y(t) + 0.5, y2: Y(t) + 0.5, stroke: t === 0 ? RULE_STRONG : RULE, "stroke-width": 1 }));
      svg.appendChild(svgEl("text", { x: mL - 8, y: Y(t) + 4, "text-anchor": "end", "font-size": 11, fill: MUTED }, String(t)));
    });

    /* reference lines: behind the bars, labelled in the right gutter. Each label is centred on its
     * line; two labels that would touch move apart, half the distance each. */
    var refYs = [], refNotes = [], lead = 12.5, blocks = [];
    (panel.refs || []).slice().sort(function (a, b) { return b.value - a.value; }).forEach(function (r) {
      var ry = Math.round(Y(r.value)) + 0.5, lines = refLines(r, wrap);
      var b = { lines: lines, first: ry + 4 - (lines.length - 1) * lead / 2, span: (lines.length - 1) * lead };
      var up = blocks[blocks.length - 1];
      if (up) {
        var clash = up.first + up.span + 11 - (b.first - 9);
        if (clash > 0) {
          var lift = Math.min(clash / 2, Math.max(0, up.first - 11));
          up.first -= lift; b.first += clash - lift;
        }
      }
      blocks.push(b);
      refYs.push(ry);
      svg.appendChild(svgEl("line", { x1: mL, x2: mL + plotW + 4, y1: ry, y2: ry, stroke: MUTED, "stroke-width": 1, "stroke-dasharray": "4 3" }));
      refNotes.push("reference, " + r.label + " " + r.value.toFixed(1));
    });
    blocks.forEach(function (b) {
      b.lines.forEach(function (line, i) {
        var text = svgEl("text", { x: mL + plotW + 10, y: b.first + i * lead, "font-size": 11 });
        piSpans(text, line.map(function (w, j) {
          return { t: w.t + (j < line.length - 1 ? " " : ""), fill: w.value ? INK : MUTED, weight: w.value ? 500 : null };
        }));
        svg.appendChild(text);
      });
    });

    /* bars */
    var x = mL + (plotW - (countBars(panel) * pitch + (G - 1) * gap)) / 2;
    var values = [], summary = [];
    groups.forEach(function (g) {
      var gx0 = x, said = [];
      KEYS.forEach(function (k) {
        var v = g.bars[k];
        if (v == null) return;
        var ser = D.series[k], top = Y(v), bx = x + (pitch - barW) / 2;
        var bar = svgEl("g", { "class": "bar" });
        bar.appendChild(svgEl("path", { "class": "bar-shape", d: barPath(bx, top, barW, floor - top), fill: ser.color }));
        /* a generous, invisible hit area */
        bar.appendChild(svgEl("rect", { x: x, y: mT, width: pitch, height: plotH + 6, fill: "transparent" }));
        var who = (G > 1 || panel.sub ? g.label + " · " : "") + ser.label;
        bar.addEventListener("pointerenter", function () {
          svg.classList.add("hovering"); bar.classList.add("hot");
          showTip(bar.firstChild, piHTML(who) + "&ensp;<b>" + v + "%</b>&ensp;" + panel.title.toLowerCase());
        });
        bar.addEventListener("pointerleave", function () {
          svg.classList.remove("hovering"); bar.classList.remove("hot"); hideTip();
        });
        svg.appendChild(bar);

        /* The value sits just above its bar. If a reference line would run through it, it moves
         * clear above that line, so it cannot be read as the line's own value. */
        var vy = top - 6, tries = refYs.length;
        while (tries-- > 0) {
          refYs.forEach(function (ry) { if (ry > vy - valSize - 1 && ry < vy + 3.5) vy = ry - 5; });
        }
        values.push(svgEl("text", {
          "class": "bar-val", x: x + pitch / 2, y: vy, "text-anchor": "middle", "font-size": valSize,
          "font-weight": k === "insync" ? 600 : 400, fill: k === "insync" ? INK : INK_SOFT,
          stroke: SURFACE, "stroke-width": 3.5, "stroke-linejoin": "round", "paint-order": "stroke"
        }, String(v)));

        if (named) {
          svg.appendChild(svgEl("text", {
            "class": "xl", x: x + pitch / 2, y: floor + 18, "text-anchor": "middle", "font-size": nameSize,
            "font-weight": k === "insync" ? 600 : 400, fill: k === "insync" ? INK : MUTED
          }, ser.label));
        }
        said.push(ser.label + " " + v);
        x += pitch;
      });
      if (G > 1) {
        svg.appendChild(svgEl("text", {
          "class": "xl", x: (gx0 + x) / 2, y: floor + 6 + nameRow + 15, "text-anchor": "middle", "font-size": 12.5,
          "font-weight": 500, fill: INK
        }, g.label));
      }
      summary.push(g.label + ": " + said.join(", "));
      x += gap;
    });
    values.forEach(function (t) { svg.appendChild(t); });

    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", panel.title + " (" + panel.unit + "). " + summary.concat(refNotes).join(". ") + ".");
  }

  function buildTable(spec) {
    var t = spec.table;
    var thead = el("thead", {}, [el("tr", {}, t.cols.map(function (c, i) {
      return el("th", { scope: "col", "class": i ? "num" : "", text: c });
    }))]);
    var tbody = el("tbody");
    t.rows.forEach(function (r) {
      if (r.head) {
        tbody.appendChild(el("tr", { "class": "group-head" }, [el("th", { colspan: t.cols.length, scope: "colgroup", html: piHTML(r.head) })]));
      } else {
        tbody.appendChild(el("tr", { "class": r.insync ? "is-insync" : (r.muted ? "muted" : "") }, r.cells.map(function (c, i) {
          return el("td", { "class": i ? "num" : "", html: piHTML(c) });
        })));
      }
    });
    return el("div", { "class": "tbl-wrap" }, [el("table", {}, [el("caption", { "class": "sr-only", text: t.caption }), thead, tbody])]);
  }

  function buildChart(card) {
    var spec = D.charts[card.getAttribute("data-chart")];
    if (!spec) return;
    empty(card);

    var used = {}, hasRef = false;
    spec.panels.forEach(function (p) {
      if (p.refs && p.refs.length) hasRef = true;
      p.groups.forEach(function (g) { KEYS.forEach(function (k) { if (g.bars[k] != null) used[k] = true; }); });
    });

    var legend = el("ul", { "class": "legend", "aria-label": "Legend" }, KEYS.filter(function (k) { return used[k]; }).map(function (k) {
      return el("li", {}, [el("i", { style: "background:" + D.series[k].color }), el("span", { text: D.series[k].label })]);
    }));
    if (hasRef) legend.appendChild(el("li", { "class": "ref" }, [el("i"), el("span", { text: "reference" })]));

    var solo = spec.panels[0].groups.length === 1 ? spec.panels[0].groups[0].label : "";
    var note = el("span", { "class": "chart-note", html: piHTML((solo ? solo + ". " : "") + spec.baseNote + ".") });
    var panelsEl = el("div", { "class": "panels" + (spec.panels.length === 1 ? " single" : "") });

    /* the table view: a plus that folds into a minus when the table is open */
    var mark = svgEl("svg", { viewBox: "0 0 11 11", fill: "none", stroke: "currentColor", "stroke-width": 1.4, "stroke-linecap": "round", "aria-hidden": "true" });
    mark.appendChild(svgEl("path", { d: "M1.5 5.5h8" }));
    mark.appendChild(svgEl("path", { "class": "v", d: "M5.5 1.5v8" }));
    var summary = el("summary", {}, [el("span", { text: "Show the numbers as a table" })]);
    summary.insertBefore(mark, summary.firstChild);
    var details = el("details", {}, [summary, buildTable(spec)]);

    card.appendChild(el("div", { "class": "chart-top" }, [legend, note]));
    card.appendChild(panelsEl);
    card.appendChild(details);
    if (spec.layout === "rows" || spec.panels.length === 1) card.classList.add("narrow");

    var mode = null;
    fit(card, function (cardW) {
      /* On a narrow card, a panel with several groups becomes one small plot per group. */
      var split = cardW < 560;
      if (split === mode) return;
      mode = split;
      empty(panelsEl);
      /* "rows": panels stacked in one column, bars aligned from panel to panel */
      var rows = !split && spec.layout === "rows";
      panelsEl.classList.toggle("rows", rows);

      var plots = [];
      spec.panels.forEach(function (p) {
        var parts = split && p.groups.length > 1 ? p.groups.map(function (g) { return { groups: [g], sub: g.label }; }) : [{ groups: p.groups }];
        parts.forEach(function (q) {
          plots.push({ title: p.title, sub: q.sub, unit: p.unit, better: p.better, max: p.max, ticks: p.ticks, groups: q.groups, refs: p.refs, plotH: rows ? 170 : p.plotH });
        });
      });

      var drawn = plots.map(function (p) {
        var svg = svgEl("svg");
        var box = el("div", { "class": "panel" }, [
          el("p", { "class": "panel-title", text: p.title + (p.sub ? " · " + p.sub : "") }),
          el("p", { "class": "dir", text: (p.better === "up" ? "↑ higher is better" : "↓ lower is better") + " · " + p.unit })
        ]);
        box.appendChild(svg);
        panelsEl.appendChild(box);
        reveal(box);
        return { plot: p, svg: svg, box: box };
      });

      drawn.forEach(function (d) {
        fit(d.box, function (w) {
          var own = gutterFor(d.plot, w), mR = own.width;
          /* Panels that sit under one another share the gutter, so their bars line up. */
          if (drawn.length > 1 && w > panelsEl.clientWidth * 0.75) {
            drawn.forEach(function (o) { mR = Math.max(mR, gutterFor(o.plot, w).width); });
          }
          drawPanel(d.svg, d.plot, w, mR, own.wrap);
        });
      });
    });
  }

  /* Chart motion. The first time a plot scrolls into view its bars grow from the baseline and their values fade in;
   * a TL;DR card fills its gain from the starting value. Until then the "pre" class hides those marks. With reduced
   * motion, or without IntersectionObserver or Web Animations, nothing is hidden and nothing moves. */
  var revealIO = null;
  if (!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) &&
      "IntersectionObserver" in window && Element.prototype.animate) {
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        revealIO.unobserve(en.target);
        part(function () { play(en.target); });
        en.target.classList.remove("pre");
      });
    }, { threshold: 0.35 });
  }
  function reveal(box) { if (revealIO) { box.classList.add("pre"); revealIO.observe(box); } }
  function play(box) {
    $$(".bar-shape", box).forEach(function (p, i) {
      p.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
        { duration: 700, delay: 80 * i, easing: "cubic-bezier(.2,.75,.25,1)", fill: "backwards" });
    });
    $$(".bar-val", box).forEach(function (t, i) {
      t.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 320, delay: 80 * i + 430, easing: "ease-out", fill: "backwards" });
    });
    $$(".gain-fill", box).forEach(function (l) {
      var run = (+l.getAttribute("x2")) - (+l.getAttribute("x1"));
      var opts = { duration: 900, delay: 150, easing: "cubic-bezier(.2,.75,.25,1)", fill: "backwards" };
      l.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], opts);
      $$(".gain-dot", box).forEach(function (d) {
        d.animate([{ transform: "translateX(" + (-run) + "px)" }, { transform: "translateX(0)" }], opts);
      });
    });
  }

  $$(".chart-card[data-chart]").forEach(function (card) { part(function () { buildChart(card); }); });

  /* =========================================================== TL;DR cards */

  /* One 0-100 track per card: a grey dot at the starting value, an orange dot at the InSync value,
   * and the gain filled in between. The same scale in every card. */
  function drawGain(svg, c) {
    var W = Math.floor(svg.getBoundingClientRect().width) || 220;
    empty(svg);
    var H = 78, yT = 37, x0 = 16, x1 = W - 28;
    function X(v) { return x0 + (x1 - x0) * v / 100; }
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("height", H);

    svg.appendChild(svgEl("line", { x1: x0, x2: x1, y1: yT, y2: yT, stroke: "#E4E0D6", "stroke-width": 8, "stroke-linecap": "round" }));
    svg.appendChild(svgEl("text", { x: 0, y: yT + 4, "font-size": 10.5, "font-family": "var(--mono)", fill: MUTED }, "0"));
    svg.appendChild(svgEl("text", { x: W, y: yT + 4, "text-anchor": "end", "font-size": 10.5, "font-family": "var(--mono)", fill: MUTED }, "100"));
    svg.appendChild(svgEl("line", { "class": "gain-fill", x1: X(c.from), x2: X(c.to), y1: yT, y2: yT, stroke: D.series.insync.color, "stroke-width": 8 }));
    svg.appendChild(svgEl("circle", { cx: X(c.from), cy: yT, r: 8, fill: D.series.base.color, stroke: SURFACE, "stroke-width": 2.5 }));
    svg.appendChild(svgEl("circle", { "class": "gain-dot", cx: X(c.to), cy: yT, r: 9, fill: D.series.insync.color, stroke: SURFACE, "stroke-width": 2.5 }));

    /* a row of two texts, each centred on its dot; when they would touch they move apart symmetrically */
    function pair(y, size, family, a, b) {
      var ta = svgEl("text", { y: y, "text-anchor": "middle", "font-size": size, "font-family": family, fill: INK_SOFT }, a);
      var tb = svgEl("text", { y: y, "text-anchor": "middle", "font-size": size, "font-family": family, "font-weight": 600, fill: INK }, b);
      svg.appendChild(ta); svg.appendChild(tb);
      var wa = ta.getComputedTextLength() || a.length * size * 0.6, wb = tb.getComputedTextLength() || b.length * size * 0.6;
      var xa = X(c.from), xb = X(c.to), apart = (wa + wb) / 2 + 9;
      if (xb - xa < apart) { var mid = (xa + xb) / 2; xa = mid - apart / 2; xb = mid + apart / 2; }
      var shift = Math.max(0, wa / 2 - xa) - Math.max(0, xb + wb / 2 - W);
      ta.setAttribute("x", xa + shift); tb.setAttribute("x", xb + shift);
    }
    pair(yT - 17, 13, "var(--mono)", String(c.from), String(c.to));
    pair(yT + 29, 12, "var(--sans)", c.fromLabel, c.toLabel);
  }

  part(function () {
    var host = $("#gains");
    if (!host) return;
    D.headline.forEach(function (c) {
      var track = svgEl("svg", { "class": "gain-track", role: "img", "aria-label": "Task success on a scale from 0 to 100 percent: " + c.fromLabel + " " + c.from + ", " + c.toLabel + " " + c.to + "." });
      var arrow = svgEl("svg", { "class": "arrow", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
      arrow.appendChild(svgEl("path", { d: "M3 8h10M9 4l4 4-4 4" }));
      var card = el("a", { "class": "gain-card", href: c.href }, [
        el("h3", { text: c.title }),
        el("p", { "class": "sub", html: piHTML(c.sub) }),
        el("p", { "class": "delta", html: esc(c.delta.replace(" pp", "")) + "<small>pp task success</small>" })
      ]);
      card.appendChild(arrow);
      card.appendChild(track);
      host.appendChild(card);
      reveal(card);
      fit(card, function () { drawGain(track, c); });
    });
  });

  /* ====================================================== efficiency tiles */

  part(function () {
    var host = $("#tiles");
    if (!host) return;
    D.efficiency.forEach(function (e) {
      host.appendChild(el("div", { "class": "tile" }, [
        el("p", { "class": "v", text: e.value }),
        el("p", { "class": "w", text: e.what }),
        el("p", { "class": "t", text: e.target })
      ]));
    });
  });

  /* ===================================================== hero illustration */

  part(function () {
    var host = $("#lanes"), btn = $("#sync-btn");
    if (!host) return;
    var lanes = D.hero.lanes, N = lanes[0].turns.length;
    var HI = "#F3F1EC", MU = "#A7A297", AC = "#F2853F", BAD = "#EC5B52";
    var views = [];
    var cur = 1, shown = N, timer = null, playing = false;
    var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var frozen = !!window.INSYNC_STATIC;

    host.style.display = "flex"; host.style.flexDirection = "column"; host.style.gap = "12px";

    lanes.forEach(function (lane) {
      var svg = svgEl("svg");
      var say = el("p", { "class": "lane-say" });
      var box = el("div", { "class": "lane " + lane.id }, [
        el("div", { "class": "lane-head" }, [el("p", { "class": "lane-name", text: lane.name }), el("p", { "class": "lane-sub", text: lane.sub })])
      ]);
      box.appendChild(svg); box.appendChild(say);
      host.appendChild(box);
      var view = { lane: lane, svg: svg, say: say, segs: [], cursor: null, tw: 0, ticks: [] };
      views.push(view);
      fit(box, function () { drawLane(view); sizeCaptions(); paint(); });
    });

    function caption(t, k) {
      var bad = t.w !== t.p;
      return '<span class="t">T' + (k + 1) + "</span><span>“" + esc(t.cmd) + "”</span>" +
             '<span class="st ' + (bad ? "bad" : "ok") + '"><b>' + (bad ? "✕ out of sync" : "✓ in sync") + "</b> · " + esc(t.note) + "</span>";
    }

    /* The caption box is as tall as the tallest caption of any turn in either lane, so the hero
     * (and everything under it) keeps one height while the illustration plays. */
    function sizeCaptions() {
      var tallest = 0;
      views.forEach(function (v) {
        v.say.style.minHeight = "";
        v.lane.turns.forEach(function (t, k) {
          v.say.innerHTML = caption(t, k);
          tallest = Math.max(tallest, Math.ceil(v.say.getBoundingClientRect().height));
        });
      });
      views.forEach(function (v) { v.say.style.minHeight = tallest + "px"; });
    }

    function drawLane(v) {
      var svg = v.svg, lane = v.lane;
      var W = Math.floor(svg.getBoundingClientRect().width) || 520;
      empty(svg);
      var gut = 62, tw = (W - gut - 4) / N, yH = 24, yE = 66, off = 7, yM = 94, H = 124;
      function yl(state) { return state ? yH : yE; }
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("height", H);
      v.tw = tw; v.segs = []; v.ticks = [];

      [["holding", yH], ["empty", yE]].forEach(function (l) {
        svg.appendChild(svgEl("text", { x: 0, y: l[1] + 4, "font-size": 11, "font-family": "var(--mono)", fill: MU }, l[0]));
        svg.appendChild(svgEl("line", { x1: gut, x2: W - 4, y1: l[1] + 0.5, y2: l[1] + 0.5, stroke: "rgba(255,255,255,0.08)" }));
      });

      v.cursor = svgEl("rect", { "class": "cursor", x: gut + 2, y: 4, width: tw - 4, height: H - 8, rx: 9, fill: "rgba(255,255,255,0.06)" });
      svg.appendChild(v.cursor);

      lane.turns.forEach(function (t, k) {
        var xa = gut + k * tw, xb = xa + tw, xc = xa + tw / 2, prev = lane.turns[k - 1];
        var g = svgEl("g", { "class": "seg" });
        var bad = t.w !== t.p;
        if (bad) {
          var top = Math.min(yl(t.p) - off, yl(t.w)), bot = Math.max(yl(t.p) - off, yl(t.w));
          g.appendChild(svgEl("rect", { x: xa + 5, y: top, width: tw - 10, height: bot - top, rx: 5, fill: "rgba(236,91,82,0.2)" }));
        }
        function step(a, b, dy) {
          return (prev && a !== b ? "M" + xa + "," + (yl(a) + dy) + "V" + (yl(b) + dy) : "M" + xa + "," + (yl(b) + dy)) + "H" + xb;
        }
        g.appendChild(svgEl("path", { d: step(prev ? prev.w : t.w, t.w, 0), fill: "none", stroke: HI, "stroke-width": 2.5, "stroke-linecap": "round", "stroke-linejoin": "round" }));
        g.appendChild(svgEl("path", { d: step(prev ? prev.p : t.p, t.p, -off), fill: "none", stroke: AC, "stroke-width": 2.5, "stroke-linecap": "round", "stroke-linejoin": "round" }));
        if (bad) {
          g.appendChild(svgEl("circle", { cx: xc, cy: yM, r: 8.5, fill: BAD }));
          g.appendChild(svgEl("path", { d: "M" + (xc - 3) + "," + (yM - 3) + "l6,6M" + (xc + 3) + "," + (yM - 3) + "l-6,6", stroke: "#1A1113", "stroke-width": 1.8, "stroke-linecap": "round" }));
        } else {
          g.appendChild(svgEl("circle", { cx: xc, cy: yM, r: 8, fill: "none", stroke: "rgba(255,255,255,0.28)", "stroke-width": 1.2 }));
          g.appendChild(svgEl("path", { d: "M" + (xc - 3.6) + "," + (yM + 0.2) + "l2.6,2.6l4.6,-5.2", fill: "none", stroke: lane.id === "in" ? AC : HI, "stroke-width": 1.7, "stroke-linecap": "round", "stroke-linejoin": "round" }));
        }
        svg.appendChild(g);
        v.segs.push(g);
        var tick = svgEl("text", { x: xc, y: H - 5, "text-anchor": "middle", "font-size": 10.5, "font-family": "var(--mono)", fill: MU }, "T" + (k + 1));
        svg.appendChild(tick);
        v.ticks.push(tick);
        var hit = svgEl("rect", { "class": "hit", x: xa, y: 0, width: tw, height: H, fill: "transparent" });
        hit.addEventListener("click", function () { stop(); shown = N; cur = k; paint(); });
        svg.appendChild(hit);
      });
    }

    function paint() {
      views.forEach(function (v) {
        v.segs.forEach(function (g, k) { g.classList.toggle("on", k < shown); });
        v.ticks.forEach(function (t, k) { t.setAttribute("fill", k === cur ? HI : MU); });
        if (v.cursor) {
          v.cursor.style.transform = "translateX(" + (cur * v.tw) + "px)";
          v.cursor.style.opacity = shown > 0 ? 1 : 0;
        }
        v.say.innerHTML = shown === 0 ? "" : caption(v.lane.turns[cur], cur);
      });
    }

    /* The loop: hold the finished picture on the two telling turns, then replay turn by turn. */
    var script = [];
    script.push({ shown: N, cur: 1, wait: 3600 }, { shown: N, cur: 3, wait: 3600 }, { shown: 0, cur: 0, wait: 500 });
    for (var i = 1; i <= N; i++) script.push({ shown: i, cur: i - 1, wait: i === 2 || i === 4 ? 2300 : 1300 });
    script.push({ shown: N, cur: N - 1, wait: 1200 });
    var at = 0;

    function tick() {
      var f = script[at];
      shown = f.shown; cur = f.cur; paint();
      at = (at + 1) % script.length;
      timer = setTimeout(tick, f.wait);
    }
    function play() { if (playing) return; playing = true; label(); tick(); }
    function stop() { playing = false; clearTimeout(timer); label(); }
    function label() {
      if (!btn) return;
      btn.querySelector("span").textContent = playing ? "Pause" : "Play";
      btn.querySelector("path").setAttribute("d", playing ? "M1.5 1h2.4v8H1.5zM6.1 1h2.4v8H6.1z" : "M2 1l7 4-7 4z");
      btn.setAttribute("aria-label", playing ? "Pause the illustration" : "Play the illustration");
    }

    if (btn && !frozen) {
      btn.addEventListener("click", function () { if (playing) stop(); else { at = 2; play(); } });
      btn.hidden = false;
    }
    paint();
    if (!reduce && !frozen) play(); else label();
  });
})();
