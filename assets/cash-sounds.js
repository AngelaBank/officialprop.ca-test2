/* OfficialProp cash sound effects — synthesized with Web Audio API.
   No audio files, no licensing issues, works offline.
   Sounds: coin clink, coins falling, ka-ching, cash register, key click, soft thud.
   Mute toggle bottom-right, preference in localStorage "officialprop-sound". */
(function () {
  'use strict';
  var LS_KEY = 'officialprop-sound';
  var enabled = true;
  try { enabled = localStorage.getItem(LS_KEY) !== 'off'; } catch (e) { /* private mode */ }

  var ctx = null, master = null, noiseBuf = null;

  function ensureCtx() {
    if (ctx) { if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.15; /* tasteful overall volume */
    var comp = null;
    try { comp = ctx.createDynamicsCompressor(); } catch (e) { comp = null; }
    if (comp) { master.connect(comp); comp.connect(ctx.destination); }
    else master.connect(ctx.destination);
    /* shared white-noise buffer for drawer / key / tick noises */
    var len = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  function tone(freq, t0, dur, gain, type, glideTo) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function noise(t0, dur, gain, filterType, f0, f1, q) {
    var src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var flt = ctx.createBiquadFilter(); flt.type = filterType; flt.Q.value = q || 0.8;
    flt.frequency.setValueAtTime(f0, t0);
    if (f1) flt.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  /* One metallic coin clink. base ~ fundamental; partials like a real coin. */
  function coinAt(t0, base, vol) {
    var v = vol == null ? 0.5 : vol;
    tone(base, t0, 0.22, 0.35 * v, 'sine');
    tone(base * 2.76, t0, 0.14, 0.18 * v, 'sine');
    tone(base * 5.4, t0, 0.07, 0.07 * v, 'triangle');
    noise(t0, 0.03, 0.10 * v, 'highpass', 6000);
  }

  function bellAt(t0, vol) {
    tone(2093, t0, 0.7, 0.30 * vol, 'sine');
    tone(2637, t0, 0.55, 0.18 * vol, 'sine');
    tone(4186, t0, 0.3, 0.08 * vol, 'sine');
  }

  var sounds = {
    /* stack stepper / small selection; dir +1 pitches up, -1 down */
    coin: function (dir) {
      var base = dir && dir < 0 ? 3400 : 4200;
      coinAt(ctx.currentTime, base * (0.97 + Math.random() * 0.06), 0.55);
    },
    /* several coins falling on the floor, descending */
    coinsFall: function () {
      var t = ctx.currentTime, n = 7;
      for (var i = 0; i < n; i++) {
        var base = 5400 - i * 320 + Math.random() * 500;
        coinAt(t + i * (0.045 + Math.random() * 0.04), base, 0.4 + Math.random() * 0.25);
      }
      coinAt(t + n * 0.06 + 0.06, 2900, 0.5); /* last coin settles */
    },
    /* cash-register ka-ching: drawer burst + bell + coin arpeggio */
    kaching: function () {
      var t = ctx.currentTime;
      noise(t, 0.16, 0.35, 'bandpass', 900, 2400, 1.2);       /* drawer springs open */
      tone(180, t, 0.12, 0.25, 'triangle', 90);                 /* drawer thock */
      bellAt(t + 0.05, 1);                                      /* register bell */
      [3800, 4600, 5400].forEach(function (f, i) { coinAt(t + 0.08 + i * 0.06, f, 0.45); });
    },
    /* fuller cha-ching for a confirmed order: drawer slide + bell + coins */
    register: function () {
      var t = ctx.currentTime;
      noise(t, 0.38, 0.30, 'lowpass', 500, 2600);               /* drawer slides out */
      tone(140, t + 0.30, 0.16, 0.30, 'triangle', 75);          /* drawer stops */
      bellAt(t + 0.34, 1.15);                                   /* big bell ding */
      for (var i = 0; i < 8; i++) {
        coinAt(t + 0.38 + i * (0.05 + Math.random() * 0.04), 5200 - i * 300 + Math.random() * 400, 0.45);
      }
      bellAt(t + 0.95, 0.7);                                    /* closing ding */
    },
    /* subtle register key click */
    click: function () {
      var t = ctx.currentTime;
      noise(t, 0.035, 0.30, 'bandpass', 2200, 1400, 2);
      tone(320, t, 0.05, 0.16, 'triangle', 190);
    },
    /* very soft low thud for validation errors */
    thud: function () {
      var t = ctx.currentTime;
      tone(115, t, 0.20, 0.35, 'sine', 65);
      noise(t, 0.09, 0.10, 'lowpass', 420);
    }
  };

  function play(name, arg) {
    if (!enabled) return;
    try {
      if (!ensureCtx()) return;
      sounds[name](arg);
    } catch (e) { /* sound must never break the page */ }
  }

  window.CashSounds = {
    coin: function (dir) { play('coin', dir); },
    coinsFall: function () { play('coinsFall'); },
    kaching: function () { play('kaching'); },
    register: function () { play('register'); },
    click: function () { play('click'); },
    thud: function () { play('thud'); },
    isEnabled: function () { return enabled; },
    setEnabled: function (on) {
      enabled = !!on;
      try { localStorage.setItem(LS_KEY, enabled ? 'on' : 'off'); } catch (e) {}
      updateToggle();
    }
  };

  /* ---------- mute toggle ---------- */
  var toggleBtn = null;
  function speakerSvg(on) {
    var waves = on
      ? '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.4 5.6a9 9 0 0 1 0 12.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
      : '<path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
    return '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4z" fill="currentColor"/>' + waves + '</svg>';
  }
  function updateToggle() {
    if (!toggleBtn) return;
    toggleBtn.innerHTML = speakerSvg(enabled);
    var isFr=document.documentElement.lang==='fr'; toggleBtn.setAttribute('aria-label', isFr ? (enabled?'Couper les sons d’argent':'Activer les sons d’argent') : (enabled ? 'Mute cash sounds' : 'Unmute cash sounds'));
    toggleBtn.setAttribute('aria-pressed', enabled ? 'false' : 'true');
    toggleBtn.title = isFr ? (enabled?'Sons d’argent : activés':'Sons d’argent : coupés') : (enabled ? 'Cash sounds: on' : 'Cash sounds: off');
    toggleBtn.style.opacity = enabled ? '1' : '0.55';
  }
  function addToggle() {
    if (toggleBtn || !document.body) return;
    toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.id = 'cash-sound-toggle';
    toggleBtn.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9998;' +
      'width:48px;height:48px;border-radius:9999px;border:1px solid rgba(0,0,0,.15);' +
      'background:rgba(255,255,255,.92);color:#166534;box-shadow:0 4px 14px rgba(0,0,0,.18);' +
      'display:flex;align-items:center;justify-content:center;cursor:pointer;' +
      'margin-bottom:env(safe-area-inset-bottom)';
    toggleBtn.addEventListener('click', function () {
      window.CashSounds.setEnabled(!enabled);
      if (enabled) play('coin', 1); /* little confirmation clink when turning on */
    });
    document.body.appendChild(toggleBtn);
    updateToggle();
  }

  /* ---------- hooks (event delegation, never blocks anything) ---------- */
  function closest(el, sel) {
    try { return el && el.closest ? el.closest(sel) : null; } catch (e) { return null; }
  }
  var PACK_LINK = /^(sample|standard|mid|pro|large|bulk)-pack(\/|$)/;

  document.addEventListener('click', function (ev) {
    try {
      var t = ev.target;
      if (closest(t, '#cash-sound-toggle')) return;

      /* stack steppers: product pages + checkout bonus rows */
      var stepper = closest(t, '.assign-btn,[data-bonus]');
      if (stepper) {
        if (stepper.disabled) { play('thud'); return; }
        var d = parseInt(stepper.getAttribute('data-delta') || stepper.getAttribute('data-d') || '1', 10);
        play('coin', d < 0 ? -1 : 1);
        return;
      }
      /* cart quantity +/- */
      var qty = closest(t, '[data-act="plus"],[data-act="minus"],.quantity-btn');
      if (qty) {
        var act = qty.getAttribute('data-act') || qty.getAttribute('data-action') || '';
        play('coin', (act === 'minus' || act === 'decrease') ? -1 : 1);
        return;
      }
      /* add to cart */
      var add = closest(t, '#add-to-cart-btn,[data-add-to-cart]');
      if (add) { if (!add.disabled) play('kaching'); return; }
      /* payment method + popup buttons + register keys */
      if (closest(t, '.pay-btn,#sp-switch,#sp-toggle,#sp-popup-close,#sp-popup-no,#sp-open,#copy-addr')) {
        play('click');
        return;
      }
      var a = closest(t, 'a[href]');
      if (a) {
        var href = a.getAttribute('href') || '';
        var text = (a.textContent || '').trim();
        if (/checkout\/?(index\.html)?$/.test(href) || text === 'Confirm Order') { play('coinsFall'); return; }
        var seg = href.replace(/^(\.\.\/|\.\/)+/, '').replace(/^products\//, '');
        if (PACK_LINK.test(seg) && (text === 'Build My Mix' || a.querySelector('img'))) { play('coinsFall'); return; }
      }
    } catch (e) { /* never interfere with clicks */ }
  }, false);

  /* checkout: register sound on order success, soft thud on validation error */
  function watchCheckout() {
    var success = document.getElementById('success');
    var placeErr = document.getElementById('place-error');
    if (!success && !placeErr) return;
    var lastThud = 0;
    var mo = new MutationObserver(function () {
      try {
        if (success && !success.classList.contains('hidden') && !success.dataset.cashPlayed) {
          success.dataset.cashPlayed = '1';
          play('register');
        }
        if (placeErr && !placeErr.classList.contains('hidden') && placeErr.textContent.trim()) {
          var now = Date.now();
          if (now - lastThud > 1200) { lastThud = now; play('thud'); }
        }
      } catch (e) {}
    });
    if (success) mo.observe(success, { attributes: true, attributeFilter: ['class'] });
    if (placeErr) mo.observe(placeErr, { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true });
  }

  function init() { addToggle(); watchCheckout(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
