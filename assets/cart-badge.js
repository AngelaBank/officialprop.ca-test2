/* OfficialProp cart badge — authoritative count from localStorage. */
(function () {
  'use strict';

  var STORAGE_KEY = 'officialprop-order';
  var lastRendered = null;

  function cartCount() {
    try {
      var order = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(order)) return 0;
      return order.reduce(function (sum, item) {
        var qty = item && Number(item.qty);
        if (!isFinite(qty) || qty < 1) qty = 1;
        return sum + Math.floor(qty);
      }, 0);
    } catch (e) {
      return 0;
    }
  }

  function badges() {
    var found = document.querySelectorAll('[data-cart-badge]');
    if (found.length) return found;
    return document.querySelectorAll('a[aria-label="Cart"] span');
  }

  function render() {
    var count = cartCount();
    var label = count > 99 ? '99+' : String(count);
    // Always re-assert: the template's fake add-to-cart handler increments
    // the badge text directly, so this script must win on every pass.
    lastRendered = count;
    Array.prototype.forEach.call(badges(), function (badge) {
      badge.setAttribute('data-cart-badge', '');
      badge.textContent = label;
      if (count > 0) {
        badge.style.display = 'flex';
        badge.style.width = 'auto';
        badge.style.minWidth = '1.25rem';
        badge.style.paddingLeft = '0.25rem';
        badge.style.paddingRight = '0.25rem';
        badge.removeAttribute('aria-hidden');
      } else {
        badge.style.display = 'none';
        badge.setAttribute('aria-hidden', 'true');
      }
      var link = badge.closest ? badge.closest('a') : null;
      if (link) {
        link.setAttribute(
          'aria-label',
          (document.documentElement.lang==='fr' ? (count>0 ? 'Panier, '+count+(count===1?' article':' articles') : 'Panier') : (count > 0 ? 'Cart, ' + count + (count === 1 ? ' item' : ' items') : 'Cart'))
        );
      }
    });
    return count;
  }

  function schedule() {
    // Let same-page cart mutations (add/remove/qty) land first.
    setTimeout(render, 0);
    setTimeout(render, 150);
  }

  function init() {
    render();
    window.addEventListener('storage', function (event) {
      if (!event.key || event.key === STORAGE_KEY) render();
    });
    window.addEventListener('officialprop-cart-changed', schedule);
    document.addEventListener('officialprop-cart-changed', schedule);
    window.addEventListener('pageshow', render);
    window.addEventListener('focus', render);
    document.addEventListener('click', schedule, true);
    // Lightweight safety net for same-page updates that fire no event
    // (cart qty/remove/clear, checkout clearing the order, template fake
    // increment). Only touches the DOM when the count actually changed
    // or the badge text was tampered with.
    setInterval(function () {
      var count = cartCount();
      var first = badges()[0];
      var shown = first ? first.textContent.trim() : null;
      var expected = count > 99 ? '99+' : String(count);
      if (count !== lastRendered || shown !== expected) render();
    }, 1000);
  }

  // Exposed for pages/tests that mutate the cart.
  window.OfficialPropCartBadge = { render: render, count: cartCount };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
