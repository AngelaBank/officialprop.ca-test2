/* OfficialProp scrub gallery.
   Hover/touch scrub by horizontal position + auto-advance while visible,
   like the original site, inside the NorthStep template. */
(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function scrubIndex(ratio, count) {
    if (count <= 1) return 0;
    var r = Math.min(0.999999, Math.max(0, ratio));
    return Math.floor(r * count);
  }

  function initGallery(el, galleryIndex) {
    var urls = (el.getAttribute("data-images") || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    if (urls.length < 2) return;
    var base = el.querySelector("img");
    if (!base) return;

    var layers = urls.map(function (url, i) {
      var img = document.createElement("img");
      img.src = url;
      img.alt = base.alt || "";
      img.loading = "lazy";
      img.decoding = "async";
      img.className = "scrub-layer" + (i === 0 ? " scrub-active" : "");
      img.setAttribute("aria-hidden", "true");
      el.appendChild(img);
      return img;
    });

    var barsWrap = document.createElement("div");
    barsWrap.className = "scrub-bars";
    barsWrap.setAttribute("aria-hidden", "true");
    var bars = urls.map(function (_, i) {
      var b = document.createElement("span");
      b.className = "scrub-bar" + (i === 0 ? " scrub-active" : "");
      barsWrap.appendChild(b);
      return b;
    });
    el.appendChild(barsWrap);

    var current = 0;
    var hovering = false;
    var visible = false;
    var timer = null;

    function show(i) {
      current = ((i % urls.length) + urls.length) % urls.length;
      layers.forEach(function (img, j) { img.classList.toggle("scrub-active", j === current); });
      bars.forEach(function (b, j) { b.classList.toggle("scrub-active", j === current); });
    }

    function stopAuto() {
      if (timer) { clearInterval(timer); timer = null; }
    }
    function startAuto() {
      stopAuto();
      if (reduced || hovering || !visible || document.hidden) return;
      timer = setInterval(function () {
        if (!hovering && visible && !document.hidden) show(current + 1);
      }, 2800 + (galleryIndex % 6) * 350);
    }

    function scrub(clientX) {
      var rect = el.getBoundingClientRect();
      if (!rect.width) return;
      show(scrubIndex((clientX - rect.left) / rect.width, urls.length));
    }

    el.addEventListener("mousemove", function (e) { hovering = true; stopAuto(); scrub(e.clientX); });
    el.addEventListener("mouseleave", function () { hovering = false; startAuto(); });
    el.addEventListener("touchstart", function () { hovering = true; stopAuto(); }, { passive: true });
    el.addEventListener("touchmove", function (e) {
      if (e.touches && e.touches[0]) scrub(e.touches[0].clientX);
    }, { passive: true });
    el.addEventListener("touchend", function () { hovering = false; startAuto(); }, { passive: true });
    el.addEventListener("touchcancel", function () { hovering = false; startAuto(); }, { passive: true });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          visible = entry.isIntersecting;
          if (visible) startAuto(); else stopAuto();
        });
      }, { threshold: 0.25 }).observe(el);
    } else {
      visible = true;
      startAuto();
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopAuto(); else startAuto();
    });

    el._scrubShow = show;
    el._scrubCurrent = function () { return current; };
  }

  function init() {
    document.querySelectorAll(".scrub-gallery").forEach(initGallery);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.OfficialPropScrub = { scrubIndex: scrubIndex, reducedMotion: reduced };
})();
