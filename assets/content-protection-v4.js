/* OfficialProp content protection deterrents.
   Honest limit: screenshots are OS-level and cannot be truly blocked by a
   web page; these measures deter casual copying/downloading/printing and
   clear the clipboard after PrintScreen where the browser allows it.
   Checkout forms and the copy-address/email buttons keep working:
   form fields stay selectable and copy buttons use the Clipboard API,
   which is unaffected by blocking copy/cut events. */
(function () {
  'use strict';
  var fr = (document.documentElement.lang || '').toLowerCase().indexOf('fr') === 0;
  var MSG = fr
    ? 'Contenu protégé — copie et téléchargement désactivés.'
    : 'Protected content — copying and downloading are disabled.';

  var toastEl = null, toastTimer = null, lastToast = 0;
  function toast() {
    var now = Date.now();
    if (now - lastToast < 1200) return;
    lastToast = now;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'op-protect-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = MSG;
    toastEl.classList.add('op-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('op-show'); }, 2400);
  }

  function inFormField(t) {
    return !!(t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]'));
  }
  // Owner exceptions: payment info copyable, BTC QR downloadable.
  function allowCopy(t) {
    return inFormField(t) || !!(t && t.closest && t.closest('[data-allow-copy]'));
  }
  function allowDownload(t) {
    return !!(t && t.closest && t.closest('[data-allow-download]'));
  }
  // Mark known payment elements copyable / QR downloadable on any page.
  document.querySelectorAll('#pay-addr, .sp-referral-link, #sp-step1-link, #success, #success-text, #success-summary, a[href*="t.me/"]').forEach(function (el) {
    el.setAttribute('data-allow-copy', '');
  });
  document.querySelectorAll('#btc-qr-wrap img').forEach(function (el) {
    el.setAttribute('data-allow-download', '');
  });

  // Right-click / long-press menu (allowed inside form fields for usability)
  document.addEventListener('contextmenu', function (e) {
    if (allowCopy(e.target) || allowDownload(e.target)) return;
    e.preventDefault();
    toast();
  });

  // Text selection outside form fields
  document.addEventListener('selectstart', function (e) {
    if (allowCopy(e.target)) return;
    e.preventDefault();
  });

  // Copy / cut outside form fields. Copy buttons use navigator.clipboard
  // directly and do not fire these events, so payment copying still works.
  ['copy', 'cut'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      if (allowCopy(e.target)) return;
      e.preventDefault();
      toast();
    });
  });

  // Dragging images/videos (and links wrapping them) out of the page
  document.addEventListener('dragstart', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('img, video') && !allowDownload(t)) {
      e.preventDefault();
      toast();
    }
  });

  function protectMedia(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('img').forEach(function (img) {
      if (img.hasAttribute('data-allow-download') || img.closest('#btc-qr-wrap')) {
        img.setAttribute('data-allow-download', '');
        img.draggable = true;
        img.setAttribute('draggable', 'true');
        return;
      }
      img.draggable = false;
      img.setAttribute('draggable', 'false');
    });
    scope.querySelectorAll('video').forEach(function (v) {
      v.draggable = false;
      v.setAttribute('draggable', 'false');
      v.setAttribute('controlsList', 'nodownload noremoteplayback');
      v.disablePictureInPicture = true;
      v.setAttribute('disablePictureInPicture', '');
    });
    if (root && root.tagName === 'IMG') { root.draggable = false; }
    if (root && root.tagName === 'VIDEO') {
      root.setAttribute('controlsList', 'nodownload noremoteplayback');
      root.disablePictureInPicture = true;
    }
  }
  protectMedia(document);
  if (window.MutationObserver) {
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1) protectMedia(n);
        });
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  // Blur shield: cover the page with a strong blur whenever the window
  // loses focus, the tab is hidden, or the page is being left, so another
  // app/window (e.g. a screenshot tool) over the browser sees an unreadable
  // screen. Removed instantly on refocus/return. Form data is untouched.
  var shieldEl = document.createElement('div');
  shieldEl.id = 'op-blur-shield';
  shieldEl.setAttribute('aria-hidden', 'true');
  shieldEl.innerHTML =
    '<div class="op-blur-card">' +
    '<svg class="op-blur-lock" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>' +
    '<span class="op-blur-brand">OfficialProp</span>' +
    '<span class="op-blur-msg">' +
    (fr
      ? 'Contenu protégé — revenez à cette fenêtre pour continuer.'
      : 'Protected content — return to this window to continue.') +
    '</span></div>';
  function attachShield() {
    if (document.body && !shieldEl.parentNode) document.body.appendChild(shieldEl);
  }
  attachShield();
  if (!shieldEl.parentNode) document.addEventListener('DOMContentLoaded', attachShield);

  var shieldHoldUntil = 0;
  var pointerOutside = false;
  // Mobile/touch: hasFocus() is unreliable (often false while the page is
  // perfectly visible), and URL-bar resizes / scroll gestures must never
  // blur the site. On touch devices the shield reacts ONLY to the page
  // actually being hidden (app switch / tab switch / pagehide).
  function isTouchBlurMode() {
    try {
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
    } catch (err) { /* ignore */ }
    if ((window.innerWidth || 9999) <= 768) return true;
    return ('ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0) &&
      (window.innerWidth || 9999) <= 1024;
  }
  function shieldOn(holdMs) {
    attachShield();
    if (holdMs) shieldHoldUntil = Math.max(shieldHoldUntil, Date.now() + holdMs);
    document.documentElement.classList.add('op-blur-shield-on');
  }
  function shieldOff(force) {
    if (!force && (pointerOutside || Date.now() < shieldHoldUntil)) return;
    document.documentElement.classList.remove('op-blur-shield-on');
  }
  function shieldSync() {
    if (isTouchBlurMode()) {
      // Mobile: visibility only. Never blur for hasFocus() === false.
      if (document.hidden || document.visibilityState === 'hidden') shieldOn();
      else shieldOff(true);
      return;
    }
    var focused = !document.hasFocus || document.hasFocus();
    if (!focused || document.hidden || document.visibilityState === 'hidden') shieldOn();
    else shieldOff();
  }
  // Initial load must never start blurred on a visible page.
  if (!document.hidden && document.visibilityState !== 'hidden') shieldOff(true);
  window.addEventListener('blur', function () {
    if (!isTouchBlurMode()) shieldOn();
  });
  window.addEventListener('focus', shieldSync);
  document.addEventListener('visibilitychange', shieldSync);
  window.addEventListener('pagehide', function () { shieldOn(); });
  window.addEventListener('pageshow', shieldSync);
  // Desktop-only aggressive poll: some overlays never fire blur. Disabled
  // on touch devices, where hasFocus() false-positives kept the site
  // permanently blurred until tapped.
  setInterval(function () {
    if (!isTouchBlurMode()) shieldSync();
  }, 250);
  // Pointer leaving the page toward another app / screenshot toolbar.
  function pointerLeft(e) {
    if (isTouchBlurMode()) return;
    if (e && e.relatedTarget) return;
    pointerOutside = true;
    shieldOn();
  }
  document.documentElement.addEventListener('mouseleave', pointerLeft);
  document.documentElement.addEventListener('pointerleave', pointerLeft);
  document.addEventListener('mouseout', function (e) {
    if (!e.relatedTarget && (!e.toElement)) pointerLeft(e);
  });
  document.documentElement.addEventListener('mouseenter', function () {
    pointerOutside = false;
    shieldSync();
  });
  document.documentElement.addEventListener('pointerenter', function () {
    pointerOutside = false;
    shieldSync();
  });
  // Overlay / split-screen changes viewport. Ignore small mobile URL-bar
  // height changes; react to width changes or large height changes.
  var lastVW = window.innerWidth || 0;
  var lastVH = window.innerHeight || 0;
  function viewportChanged() {
    if (isTouchBlurMode()) {
      // Mobile URL-bar show/hide and rotation must not blur the site.
      lastVW = window.innerWidth || 0;
      lastVH = window.innerHeight || 0;
      return;
    }
    var vv = window.visualViewport;
    var w = Math.round((vv && vv.width) || window.innerWidth || 0);
    var h = Math.round((vv && vv.height) || window.innerHeight || 0);
    var dw = Math.abs(w - lastVW);
    var dh = Math.abs(h - lastVH);
    lastVW = w; lastVH = h;
    if (dw > 2 || dh > 120) shieldOn(1800);
  }
  window.addEventListener('resize', viewportChanged);
  if (window.visualViewport && window.visualViewport.addEventListener) {
    window.visualViewport.addEventListener('resize', viewportChanged);
  }
  // No multi-touch trigger: 3-finger touches also occur during normal
  // scrolling/zooming and made the mobile shield far too aggressive.
  // Recovery: first real interaction while focused clears holds/pointer-out.
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var key = (e.key || '').toLowerCase();
      if (key === 'printscreen' || ((e.metaKey || e.ctrlKey) && e.shiftKey && key === 's')) return;
      var canClear = isTouchBlurMode()
        ? !document.hidden
        : (document.hasFocus && document.hasFocus() && !document.hidden);
      if (canClear) {
        pointerOutside = false;
        shieldHoldUntil = 0;
        shieldOff(true);
      }
    }, true);
  });

  // Keyboard shortcuts: save / print / view-source / devtools
  document.addEventListener('keydown', function (e) {
    var key = (e.key || '').toLowerCase();
    var mod = e.ctrlKey || e.metaKey;
    if (!isTouchBlurMode() &&
        (key === 'printscreen' || (mod && e.shiftKey && key === 's'))) {
      shieldOn(3000);
    }
    var blocked =
      key === 'f12' ||
      (mod && (key === 's' || key === 'p' || key === 'u')) ||
      (mod && e.shiftKey && (key === 'i' || key === 'j' || key === 'c'));
    if (blocked) {
      e.preventDefault();
      e.stopPropagation();
      toast();
      return;
    }
    if (key === 'printscreen') {
      // Best effort: replace clipboard contents where permitted.
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          var p = navigator.clipboard.writeText('');
          if (p && p.catch) p.catch(function () {});
        }
      } catch (err) { /* clipboard may be denied; ignore */ }
      toast();
    }
  }, true);
})();
