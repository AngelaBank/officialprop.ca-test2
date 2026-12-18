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
