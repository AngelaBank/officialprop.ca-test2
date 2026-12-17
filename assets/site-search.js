/* OfficialProp header search: filters the six packs + key pages. */
(function () {
  'use strict';
  var modal = document.getElementById('search-modal');
  if (!modal) return;
  var input = modal.querySelector('input[type="text"]');
  if (!input) return;
  // Resolve site root from this script's own URL.
  var script = document.currentScript;
  var root = script ? script.src.replace(/assets\/site-search\.js.*$/, '') : '/';
  var isFr = document.documentElement.lang === 'fr';
  var items = isFr ? [
    ['Pack Sample — 300 billets — 120 $', 'fr/products/sample-pack/index.html', 'sample debut 300 20 50 100 petit'],
    ['Pack Standard — 800 billets — 210 $', 'fr/products/standard-pack/index.html', 'standard 800 20 50 100'],
    ['Pack Mid — 1 600 billets — 350 $', 'fr/products/mid-pack/index.html', 'mid 1600 20 50 100'],
    ['Pack Pro — 2 500 billets — 520 $', 'fr/products/pro-pack/index.html', 'pro populaire 2500 20 50 100'],
    ['Pack Large — 4 000 billets — 760 $', 'fr/products/large-pack/index.html', 'large 4000 20 50 100'],
    ['Pack Bulk — 6 000 billets — 1 050 $', 'fr/products/bulk-pack/index.html', 'bulk 6000 20 50 100 plus gros'],
    ['Tous les packs', 'fr/products/index.html', 'packs boutique denominations melange'],
    ['Guide des packs', 'fr/size-guide/index.html', 'guide comparer tailles prix'],
    ['À propos d’OfficialProp', 'fr/about/index.html', 'a propos livraison purolator contact'],
    ['Panier', 'fr/cart/index.html', 'panier commande checkout']
  ] : [
    ['Sample Pack — 300 bills — $120', 'products/sample-pack/index.html', 'sample starter 300 20 50 100 small'],
    ['Standard Pack — 800 bills — $210', 'products/standard-pack/index.html', 'standard 800 20 50 100'],
    ['Mid Pack — 1,600 bills — $350', 'products/mid-pack/index.html', 'mid 1600 20 50 100'],
    ['Pro Pack — 2,500 bills — $520', 'products/pro-pack/index.html', 'pro popular 2500 20 50 100'],
    ['Large Pack — 4,000 bills — $760', 'products/large-pack/index.html', 'large 4000 20 50 100'],
    ['Bulk Pack — 6,000 bills — $1,050', 'products/bulk-pack/index.html', 'bulk 6000 20 50 100 largest'],
    ['All Packs', 'products/index.html', 'packs shop denominations mix'],
    ['Pack Guide', 'size-guide/index.html', 'guide compare sizes prices'],
    ['About OfficialProp', 'about/index.html', 'about delivery purolator contact'],
    ['Cart', 'cart/index.html', 'cart checkout order']
  ];
  var box = document.createElement('div');
  box.setAttribute('role', 'listbox');
  box.style.cssText = 'margin-top:12px;display:none;flex-direction:column;gap:6px';
  input.closest('div').after(box);
  function render() {
    var q = input.value.trim().toLowerCase();
    box.innerHTML = '';
    if (!q) { box.style.display = 'none'; return; }
    var hits = items.filter(function (it) {
      return (it[0] + ' ' + it[2]).toLowerCase().indexOf(q) !== -1;
    });
    if (!hits.length) {
      box.innerHTML = '<p style="font-size:14px;color:#6b7280;text-align:center;padding:8px">' + (isFr ? 'Aucun pack ne correspond à « ' : 'No pack matches “') + q.replace(/</g, '&lt;') + (isFr ? ' ». Essayez Sample, Pro, Bulk, 20, 50 ou 100.' : '”. Try Sample, Pro, Bulk, 20, 50 or 100.') + '</p>';
    } else {
      hits.forEach(function (it) {
        var a = document.createElement('a');
        a.href = root + it[1];
        a.textContent = it[0];
        a.style.cssText = 'display:flex;min-height:44px;align-items:center;padding:10px 14px;border-radius:10px;background:#f3f4f6;color:#111827;font-weight:600;text-decoration:none';
        box.appendChild(a);
      });
    }
    box.style.display = 'flex';
  }
  input.addEventListener('input', render);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var first = box.querySelector('a');
      if (first) window.location.href = first.href;
    }
  });
})();
