/* Comparison videos (base planner next to the InSync planner): one video per task, a tab per task.
 * The video on show plays while it is on screen and pauses when it leaves; nothing loads before that
 * (preload="none"). Without JavaScript every video is listed with its own controls.
 * Reduced motion: nothing starts by itself; the poster and the controls stay. */
(function () {
  "use strict";
  var figs = document.querySelectorAll(".cmp");
  if (!figs.length) return;
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  Array.prototype.forEach.call(figs, function (fig) {
    var tabs = Array.prototype.slice.call(fig.querySelectorAll(".cmp-tab"));
    var vids = Array.prototype.slice.call(fig.querySelectorAll(".cmp-video"));
    var stage = fig.querySelector(".cmp-stage");
    var cur = 0, onScreen = false;

    function play(v) {
      if (reduce) return;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }
    function show(i, restart) {
      cur = i;
      vids.forEach(function (v, j) {
        v.hidden = j !== i;
        if (j !== i) v.pause();
      });
      tabs.forEach(function (t, j) {
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
      });
      if (restart) { try { vids[i].currentTime = 0; } catch (e) {} }
      if (stage) stage.scrollLeft = 0;
      if (onScreen) play(vids[i]);
    }
    tabs.forEach(function (t, j) {
      t.addEventListener("click", function () { show(j, true); });
      t.addEventListener("keydown", function (e) {
        var k = e.key === "ArrowRight" ? j + 1 : e.key === "ArrowLeft" ? j - 1 : -1;
        if (k < 0 || k >= tabs.length) return;
        e.preventDefault(); show(k, true); tabs[k].focus();
      });
    });
    if ("IntersectionObserver" in window && stage) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          onScreen = en.isIntersecting && en.intersectionRatio >= 0.35;
          if (onScreen) play(vids[cur]); else vids[cur].pause();
        });
      }, { threshold: [0, 0.35] }).observe(stage);
    }
    fig.classList.add("cmp-js");
    show(0, false);
  });
})();
