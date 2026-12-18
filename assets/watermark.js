/* Wrap standalone product/poster/hero images in a watermark overlay span.
   Scrub galleries get the overlay from CSS ::after on the container.
   Excludes QR code, logo, icons, avatars (only prop and affiche photos). */
(function () {
  'use strict';
  function wrap() {
    document.querySelectorAll('img').forEach(function (img) {
      var src = img.getAttribute('src') || '';
      if (!/(?:prop-\d+|affiche-\d+)\.jpg(?:\?|$)/.test(src)) return;
      if (img.closest('.scrub-gallery')) return; // container overlay
      if (img.parentNode && img.parentNode.classList && img.parentNode.classList.contains('op-wm')) return;
      var span = document.createElement('span');
      span.className = 'op-wm';
      if (img.classList.contains('rounded-2xl')) span.style.borderRadius = '1rem';
      if (img.classList.contains('rounded-3xl')) span.style.borderRadius = '1.5rem';
      img.parentNode.insertBefore(span, img);
      span.appendChild(img);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrap);
  else wrap();
})();
