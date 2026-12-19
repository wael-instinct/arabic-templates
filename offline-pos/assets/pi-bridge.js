/* ==========================================================================
   Pi Bridge v1.0 - optional Pi Browser integration
   --------------------------------------------------------------------------
   The whole app works with zero blockchain. This file only adds a "Sign in
   with Pi" identity when the app is opened inside Pi Browser AND the owner
   has set a Pi App ID in config.js.

   - Outside Pi Browser: init() resolves {available:false}; nothing loads.
   - Inside Pi Browser with an App ID: loads the official Pi SDK from
     sdk.minepi.com, initialises it and exposes PiBridge.authenticate().
   - No API key, no paid service, no backend required for sign-in.
   ========================================================================== */
(function (global) {
  'use strict';

  const state = { available: false, inPiBrowser: false, user: null, sdk: null, sandbox: true, appId: '' };

  function inPiBrowser() {
    const ua = navigator.userAgent || '';
    return /PiBrowser/i.test(ua) || !!global.Pi;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector('script[data-pi-sdk]')) return resolve();
      const s = document.createElement('script');
      s.src = src; s.async = true; s.setAttribute('data-pi-sdk', '1');
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Pi SDK load failed'));
      document.head.appendChild(s);
    });
  }

  /**
   * @param {{piAppId?:string, piSandbox?:boolean}} cfg
   * @returns {Promise<{available:boolean,inPiBrowser:boolean,user:object|null}>}
   */
  async function init(cfg) {
    cfg = cfg || {};
    state.appId = String(cfg.piAppId || '').trim();
    state.sandbox = cfg.piSandbox !== false;
    state.inPiBrowser = inPiBrowser();
    document.dispatchEvent(new CustomEvent('pi:status', { detail: { inPiBrowser: state.inPiBrowser, available: false } }));
    if (!state.inPiBrowser || !state.appId) return snapshot();

    try {
      await loadScript('https://sdk.minepi.com/pi-sdk.js');
      if (!global.Pi) return snapshot();
      global.Pi.init({ version: '2.0', sandbox: state.sandbox });
      state.sdk = global.Pi;
      state.available = true;
      try {
        const auth = await global.Pi.authenticate(['username', 'payments'], onIncompletePayment);
        if (auth && auth.user) {
          state.user = { uid: auth.user.uid, username: auth.user.username };
          try { localStorage.setItem('pi:user', JSON.stringify(state.user)); } catch (e) {}
        }
      } catch (e) { /* user cancelled or scope denied - app still works */ }
    } catch (e) { /* offline or blocked - app still works */ }

    document.dispatchEvent(new CustomEvent('pi:status', { detail: snapshot() }));
    return snapshot();
  }

  function onIncompletePayment(payment) {
    // Payments are optional and off by default; this only logs so the owner
    // can see it in the console when they enable the payments scope.
    console.warn('[PiBridge] incomplete payment', payment && payment.identifier);
  }

  function snapshot() {
    return { available: state.available, inPiBrowser: state.inPiBrowser, user: state.user, sandbox: state.sandbox };
  }

  /** Optional: open a Pi payment request. Requires the owner's Pi backend. */
  async function pay(amount, memo, metadata) {
    if (!state.available || !state.sdk) throw new Error('Pi SDK not ready');
    return state.sdk.createPayment({
      amount: Number(amount),
      memo: String(memo || 'Payment'),
      metadata: metadata || {},
      // A backend endpoint is required by Pi to approve/complete payments.
      // See docs/PI.md - the app itself never needs it to run.
    }, {
      onReadyForServerApproval: (id) => console.info('approve on server:', id),
      onReadyForServerCompletion: (id, txid) => console.info('complete on server:', id, txid),
      onCancel: (id) => console.info('cancelled', id),
      onError: (err) => console.error(err)
    });
  }

  /** Draws a small "Pi" chip in any element when running inside Pi Browser. */
  function badge(el) {
    if (!el) return;
    const s = snapshot();
    if (!s.inPiBrowser) { el.innerHTML = ''; return; }
    const label = s.user ? ('Pi: ' + s.user.username) : 'Pi Browser';
    el.innerHTML = '<span class="badge acc" title="Pi Browser">' + label + '</span>';
  }

  global.PiBridge = { init, authenticate: init, pay, badge, state: snapshot, isPi: inPiBrowser };
})(window);
