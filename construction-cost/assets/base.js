/* ==========================================================================
   Instinct Arabic Base UI v1.0 - helpers (storage, money, dates, export, UI)
   No dependencies. Works offline. RTL-first.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------- tiny DOM helpers ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const on = (root, ev, sel, fn) => root.addEventListener(ev, (e) => {
    const t = e.target.closest(sel);
    if (t && root.contains(t)) fn(e, t);
  });

  /* ---------- ids & dates ---------- */
  const uid = (p) => (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = (n) => String(n).padStart(2, '0');
  const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const addMonths = (iso, n) => { const d = new Date(iso + 'T00:00:00'); const day = d.getDate(); d.setMonth(d.getMonth() + n); if (d.getDate() < day) d.setDate(0); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const diffDays = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  const monthKey = (iso) => (iso || '').slice(0, 7);
  const fmtDate = (iso) => { if (!iso) return '-'; const p = iso.slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  const fmtDateLong = (iso) => {
    if (!iso) return '-';
    try { return new Date(iso.slice(0, 10) + 'T00:00:00').toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return fmtDate(iso); }
  };
  const dayName = (iso) => { try { return new Date(iso.slice(0, 10) + 'T00:00:00').toLocaleDateString('ar-EG', { weekday: 'long' }); } catch (e) { return ''; } };
  const nowTime = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const timeAr = (t) => { if (!t) return '-'; const p = t.split(':').map(Number); const ap = p[0] < 12 ? 'ص' : 'م'; const hh = p[0] % 12 === 0 ? 12 : p[0] % 12; return hh + ':' + pad(p[1]) + ' ' + ap; };

  /* ---------- numbers ---------- */
  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const money = (n, cur) => {
    const v = round2(Number(n) || 0);
    const s = v.toLocaleString('en-US', { minimumFractionDigits: v % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 });
    return s + ' ' + (cur || 'ج.م');
  };
  const pct = (n) => round2(n) + '%';
  const AR_ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  const AR_TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  const AR_HUND = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  function arBelow1000(n) {
    const parts = []; const h = Math.floor(n / 100), r = n % 100;
    if (h) parts.push(AR_HUND[h]);
    if (r) { if (r < 20) parts.push(AR_ONES[r]); else { const t = Math.floor(r / 10), o = r % 10; parts.push(o ? AR_ONES[o] + ' و' + AR_TENS[t] : AR_TENS[t]); } }
    return parts.join(' و');
  }
  /** Arabic number-to-words for invoices (تفقيط) */
  function tafqeet(num, curName) {
    num = round2(Math.abs(Number(num) || 0));
    const whole = Math.floor(num), frac = Math.round((num - whole) * 100);
    if (whole === 0 && frac === 0) return 'صفر';
    const groups = [[1000000, 'مليون', 'مليونان', 'ملايين'], [1000, 'ألف', 'ألفان', 'آلاف']];
    let out = '';
    let rest = whole;
    for (const g of groups) {
      const val = g[0], one = g[1], two = g[2], many = g[3];
      const q = Math.floor(rest / val);
      if (q) {
        let word;
        if (q === 1) word = one; else if (q === 2) word = two; else if (q <= 10) word = arBelow1000(q) + ' ' + many; else word = arBelow1000(q) + ' ' + one;
        out += (out ? ' و' : '') + word;
        rest -= q * val;
      }
    }
    if (rest) out += (out ? ' و' : '') + arBelow1000(rest);
    let s = out + ' ' + (curName || 'جنيه');
    if (frac) s += ' و' + arBelow1000(frac) + ' قرش';
    return s;
  }

  /* ---------- storage ---------- */
  function Store(key, defaults) {
    const full = 'instinct:' + key;
    const base = () => JSON.parse(JSON.stringify(defaults || {}));
    let state;
    try { state = JSON.parse(localStorage.getItem(full) || 'null') || base(); } catch (e) { state = base(); }
    for (const k of Object.keys(base())) if (!(k in state)) state[k] = base()[k];
    const api = {
      get: () => state,
      key: full,
      save() { try { localStorage.setItem(full, JSON.stringify(state)); } catch (e) { toast('مساحة التخزين ممتلئة. صدّر نسخة احتياطية ثم احذف بيانات قديمة.', 'bad'); throw e; } return state; },
      set(patch) { Object.assign(state, patch); return api.save(); },
      reset() { state = base(); return api.save(); },
      exportJSON() { return JSON.stringify({ app: key, version: 1, exportedAt: new Date().toISOString(), data: state }, null, 2); },
      importJSON(text) {
        const obj = JSON.parse(text);
        const data = obj && obj.data ? obj.data : obj;
        if (!data || typeof data !== 'object') throw new Error('ملف غير صالح');
        state = Object.assign(base(), data); return api.save();
      }
    };
    return api;
  }

  /* ---------- export / files ---------- */
  function download(filename, content, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
  }
  function csv(rows, filename) {
    const body = rows.map((r) => r.map((c) => {
      const s = c == null ? '' : String(c);
      return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',')).join('\r\n');
    download(filename || 'export.csv', '\ufeff' + body, 'text/csv;charset=utf-8');
  }
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    text = text.replace(/^\ufeff/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => String(x).trim() !== ''));
  }

  /* ---------- UI: toast / modal / confirm ---------- */
  function ensureToasts() {
    let box = $('#toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    return box;
  }
  function toast(msg, type, ms) {
    const box = ensureToasts(); const t = document.createElement('div');
    t.className = 'toast ' + (type || ''); t.textContent = msg; box.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(6px)'; setTimeout(() => t.remove(), 220); }, ms || 2600);
  }
  function modal(html, opts) {
    opts = opts || {};
    const back = document.createElement('div'); back.className = 'modal-back';
    back.innerHTML = '<div class="modal ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true">' +
      '<div class="modal-h"><h3>' + esc(opts.title || '') + '</h3><button class="x" aria-label="إغلاق">×</button></div>' +
      '<div class="modal-b">' + html + '</div>' +
      (opts.footer === false ? '' : '<div class="modal-f">' + (opts.footer || '<button class="btn primary" data-close>تم</button>') + '</div>') + '</div>';
    document.body.appendChild(back);
    const close = () => { back.remove(); if (opts.onClose) opts.onClose(); };
    back.addEventListener('click', (e) => { if (e.target === back || e.target.hasAttribute('data-close') || e.target.classList.contains('x')) close(); });
    const keyFn = (e) => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', keyFn); } };
    document.addEventListener('keydown', keyFn);
    if (opts.onOpen) opts.onOpen(back, close);
    return { el: back, close };
  }
  function confirmDlg(message, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      let done = false;
      const m = modal('<p>' + esc(message) + '</p>', {
        title: opts.title || 'تأكيد',
        footer: '<button class="btn primary" data-yes>' + esc(opts.ok || 'تأكيد') + '</button><button class="btn ghost" data-close>إلغاء</button>',
        onClose: () => { if (!done) { done = true; resolve(false); } }
      });
      m.el.querySelector('[data-yes]').addEventListener('click', () => { done = true; m.el.remove(); resolve(true); });
    });
  }
  function printSection(html, opts) {
    opts = opts || {};
    const w = window.open('', '_blank', 'width=900,height=1000');
    if (!w) { toast('اسمح بالنوافذ المنبثقة للطباعة', 'warn'); return; }
    const css = Array.from(document.styleSheets).map((s) => { try { return Array.from(s.cssRules).map((r) => r.cssText).join('\n'); } catch (e) { return ''; } }).join('\n');
    w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(opts.title || 'طباعة') + '</title>' +
      '<style>' + css + '\n' + (opts.css || '') + '\nbody{background:#fff!important;color:#111!important;background-image:none!important;padding:0;margin:0}' +
      '.sheet{width:210mm;min-height:297mm;margin:0 auto;padding:14mm;background:#fff;color:#111;font-family:"Segoe UI",Tahoma,sans-serif}' +
      '@page{size:' + (opts.size || 'A4') + ';margin:0}</style></head><body>' + html + '</body></html>');
    w.document.close();
    setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 350);
  }

  /* ---------- misc ---------- */
  const debounce = (fn, ms) => { let t; return function () { clearTimeout(t); const a = arguments, s = this; t = setTimeout(() => fn.apply(s, a), ms || 250); }; };
  const sortBy = (arr, key, dir) => arr.slice().sort((a, b) => {
    const x = typeof key === 'function' ? key(a) : a[key], y = typeof key === 'function' ? key(b) : b[key];
    if (x === y) return 0; const r = x > y ? 1 : -1; return dir === 'desc' ? -r : r;
  });
  const sum = (arr, f) => arr.reduce((s, x) => s + (Number(typeof f === 'function' ? f(x) : x[f]) || 0), 0);
  const groupBy = (arr, f) => arr.reduce((m, x) => { const k = typeof f === 'function' ? f(x) : x[f]; (m[k] = m[k] || []).push(x); return m; }, {});
  async function sha256(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('');
  const digits = (s) => String(s || '').replace(/\D/g, '');
  /** Egyptian/international phone to wa.me format */
  const waNumber = (phone) => {
    let d = digits(phone);
    if (!d) return '';
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith('0')) d = '20' + d.slice(1);
    if (d.length === 10 && d.startsWith('1')) d = '20' + d;
    return d;
  };
  const waLink = (phone, text) => 'https://wa.me/' + waNumber(phone) + (text ? '?text=' + encodeURIComponent(text) : '');

  /* ---------- PWA ---------- */
  function registerSW(file) {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol === 'file:') return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(file || 'sw.js').catch(() => {});
    });
  }
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; document.dispatchEvent(new CustomEvent('ib:installable')); });
  async function installApp() {
    if (!deferredPrompt) { toast('التثبيت متاح من قائمة المتصفح: «إضافة إلى الشاشة الرئيسية»', 'warn', 4200); return false; }
    deferredPrompt.prompt(); const res = await deferredPrompt.userChoice; deferredPrompt = null;
    return res.outcome === 'accepted';
  }

  global.IB = {
    $, $$, esc, on, uid, todayISO, addDays, addMonths, diffDays, monthKey, fmtDate, fmtDateLong, dayName, nowTime, timeAr,
    round2, money, pct, tafqeet, Store, download, csv, parseCSV, toast, modal, confirm: confirmDlg, printSection,
    debounce, sortBy, sum, groupBy, sha256, initials, digits, waNumber, waLink, registerSW, installApp
  };
})(window);
