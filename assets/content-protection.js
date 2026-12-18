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

  function shieldOn() {
    attachShield();
    document.documentElement.classList.add('op-blur-shield-on');
  }
  function shieldOff() {
    document.documentElement.classList.remove('op-blur-shield-on');
  }
  window.addEventListener('blur', shieldOn);
  window.addEventListener('focus', shieldOff);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden || document.visibilityState === 'hidden') shieldOn();
    else shieldOff();
  });
  window.addEventListener('pagehide', shieldOn);
  window.addEventListener('pageshow', shieldOff);
  // Recovery: if a focus event was missed (some mobile browsers), the first
  // real interaction while the document has focus clears the shield.
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (type) {
    document.addEventListener(type, function () {
      if (document.hasFocus && document.hasFocus() && !document.hidden) shieldOff();
    }, true);
  });

  // Keyboard shortcuts: save / print / view-source / devtools
  document.addEventListener('keydown', function (e) {
    var key = (e.key || '').toLowerCase();
    var mod = e.ctrlKey || e.metaKey;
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
