/* صفحة الحجز العامة — للعملاء */
(function () {
  'use strict';
  const U = IB, { $, esc } = U;
  const db = U.Store('mawaeed-booking', { settings: {}, services: [], bookings: [] });
  const st = db.get().settings || {};
  const state = { serviceId: null, date: U.todayISO(), time: '' };

  const toMin = (t) => { const p = String(t || '0:0').split(':').map(Number); return (p[0] || 0) * 60 + (p[1] || 0); };
  const toTime = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const weekday = (iso) => new Date(iso + 'T00:00:00').getDay();
  const active = (b) => b.status === 'confirmed' || b.status === 'done';
  const services = () => (db.get().services || []).filter((s) => s.active !== false);
  const svc = () => services().find((s) => s.id === state.serviceId) || services()[0] || null;

  function firstOpenDate(service) {
    const today = U.todayISO();
    for (let i = 0; i < 21; i++) { const d = U.addDays(today, i); if (slotsFor(d, service).length) return d; }
    return today;
  }

  function slotsFor(dateISO, service) {
    const ranges = (st.hours || {})[weekday(dateISO)] || [];
    if (!ranges.length || !service) return [];
    const dur = Number(service.duration) || 30;
    const step = Number(st.step) || 15;
    const buf = Number(st.buffer) || 0;
    const taken = (db.get().bookings || []).filter((b) => b.date === dateISO && active(b));
    const out = [];
    ranges.forEach((r) => {
      const from = toMin(r[0]), to = toMin(r[1]);
      for (let t = from; t + dur <= to; t += step) {
        const clash = taken.some((b) => {
          const bs = toMin(b.time), be = bs + (Number(b.duration) || 30) + buf;
          return t < be && t + dur > bs;
        });
        const past = dateISO === U.todayISO() && t <= nowMin();
        if (!clash && !past) out.push(toTime(t));
      }
    });
    return out;
  }

  function render() {
    const box = $('#app');
    $('#bizName').textContent = st.business || 'احجز موعدك';
    $('#bizSub').textContent = st.address || 'اختر الخدمة والوقت المناسب';
    $('#foot').innerHTML = (st.phone ? 'للتواصل: <b dir="ltr">' + esc(st.phone) + '</b> · ' : '') + 'حجز إلكتروني بدون تطبيق';

    if (st.onlineEnabled === false) {
      box.innerHTML = '<div class="closed">الحجز الإلكتروني مغلق حاليًا. برجاء الاتصال بنا' + (st.phone ? ' على <b dir="ltr">' + esc(st.phone) + '</b>' : '') + '.</div>';
      return;
    }
    if (!services().length) {
      box.innerHTML = '<div class="closed">لم تُضف خدمات بعد.</div>';
      return;
    }
    if (!state.serviceId) state.serviceId = services()[0].id;
    const s = svc();
    if (!state.time && state.date === U.todayISO() && !slotsFor(state.date, s).length) state.date = firstOpenDate(s);
    const days = [];
    for (let i = 0; i < 14; i++) days.push(U.addDays(U.todayISO(), i));
    const slots = slotsFor(state.date, s);

    box.innerHTML =
      '<div class="step"><h3><span class="n">1</span> اختر الخدمة</h3>' +
        services().map((x) => '<div class="svc-opt' + (x.id === state.serviceId ? ' active' : '') + '" data-svc="' + x.id + '">' +
          '<div><div class="nm">' + esc(x.name) + '</div><div class="mt2">' + x.duration + ' دقيقة</div></div>' +
          '<div class="bold">' + U.money(x.price, st.currency || 'ج.م') + '</div></div>').join('') +
      '</div>' +
      '<div class="step"><h3><span class="n">2</span> اختر اليوم</h3>' +
        '<div class="daychips" style="display:flex;gap:8px;overflow:auto;padding-bottom:4px">' +
        days.map((d) => '<button class="daychip' + (d === state.date ? ' active' : '') + '" data-day="' + d + '" style="flex:0 0 auto;min-width:74px;padding:8px 12px;border-radius:12px;border:1px solid ' + (d === state.date ? 'var(--acc)' : 'var(--line-strong)') + ';background:' + (d === state.date ? 'var(--acc-soft)' : '#0a1220') + ';text-align:center;cursor:pointer">' +
          '<div style="font-size:11px;color:var(--muted)">' + U.dayName(d) + '</div><div style="font-weight:800">' + U.fmtDate(d).slice(0, 5) + '</div></button>').join('') +
        '</div></div>' +
      '<div class="step"><h3><span class="n">3</span> اختر الوقت</h3>' +
        (slots.length ? '<div class="slots" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px">' +
          slots.map((t) => '<button class="slot' + (t === state.time ? ' active' : '') + '" data-slot="' + t + '" style="padding:10px;border-radius:11px;border:1px solid ' + (t === state.time ? 'transparent' : 'var(--line-strong)') + ';background:' + (t === state.time ? 'linear-gradient(135deg,var(--acc),var(--acc-2))' : '#0a1220') + ';color:' + (t === state.time ? 'var(--acc-ink)' : 'var(--text)') + ';font-weight:700;cursor:pointer">' + U.timeAr(t) + '</button>').join('') + '</div>' :
          '<div class="closed">لا أوقات متاحة في هذا اليوم. اختر يومًا آخر.</div>') +
      '</div>' +
      '<div class="step"><h3><span class="n">4</span> بياناتك</h3>' +
        '<div class="col">' +
          '<div class="field"><label>الاسم</label><input id="c-name" placeholder="اسمك بالكامل"></div>' +
          '<div class="field"><label>رقم الموبايل / واتساب</label><input id="c-phone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
          '<div class="field"><label>ملاحظات (اختياري)</label><textarea id="c-notes" placeholder="أي تفاصيل تحب نعرفها"></textarea></div>' +
          '<button class="btn primary lg block" data-confirm' + (state.time ? '' : ' disabled') + '>تأكيد الحجز</button>' +
          (st.note ? '<div class="small muted center">' + esc(st.note) + '</div>' : '') +
        '</div></div>';
  }

  function book() {
    const name = ($('#c-name').value || '').trim();
    const phone = ($('#c-phone').value || '').trim();
    const notes = ($('#c-notes').value || '').trim();
    if (!state.time) { U.toast('اختر الوقت أولاً', 'warn'); return; }
    if (name.length < 2) { U.toast('اكتب اسمك', 'warn'); return; }
    if (U.digits(phone).length < 8) { U.toast('رقم الموبايل غير صحيح', 'warn'); return; }
    const s = svc();
    const data = db.get();
    const clash = (data.bookings || []).some((b) => b.date === state.date && active(b) &&
      toMin(b.time) < toMin(state.time) + s.duration && toMin(state.time) < toMin(b.time) + (Number(b.duration) || 30));
    if (clash) { U.toast('الوقت اتحجز للأسف. اختر وقتًا آخر.', 'bad'); state.time = ''; render(); return; }
    const b = {
      id: U.uid('bk'), code: Math.random().toString(36).slice(2, 7).toUpperCase(),
      serviceId: s.id, date: state.date, time: state.time, duration: s.duration,
      customer: name, phone, notes, status: 'confirmed', source: 'online', createdAt: new Date().toISOString()
    };
    data.bookings.push(b); db.save();
    const msg = 'حجز جديد: ' + name + ' — ' + s.name + ' — ' + U.fmtDate(b.date) + ' ' + U.timeAr(b.time) + ' — كود ' + b.code;
    $('#app').innerHTML = '<div class="done-box"><div class="badge good">تم الحجز بنجاح</div>' +
      '<div class="code num">' + b.code + '</div>' +
      '<div class="bold">' + U.fmtDateLong(b.date) + '</div>' +
      '<div class="bold" style="font-size:18px;margin-top:4px">' + U.timeAr(b.time) + '</div>' +
      '<div class="muted mt-s">' + esc(s.name) + ' · ' + U.money(s.price, st.currency || 'ج.م') + '</div>' +
      '<div class="row mt" style="justify-content:center">' +
        '<button class="btn ok" data-ics>إضافة للتقويم</button>' +
        (st.phone ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + U.waLink(st.phone, msg) + '">تأكيد على واتساب</a>' : '') +
      '</div>' +
      '<div class="small muted mt">احتفظ بالكود. لو احتجت تغيير الموعد كلمنا' + (st.phone ? ' على ' + esc(st.phone) : '') + '.</div></div>';
    const ics = $('#app [data-ics]');
    if (ics) ics.addEventListener('click', () => {
      const dt = b.date.replace(/-/g, '');
      const start = dt + 'T' + b.time.replace(':', '') + '00';
      const end = dt + 'T' + toTime(toMin(b.time) + s.duration).replace(':', '') + '00';
      const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mawaeed//AR//', 'BEGIN:VEVENT', 'UID:' + b.id,
        'DTSTAMP:' + start, 'DTSTART:' + start, 'DTEND:' + end,
        'SUMMARY:' + s.name + ' - ' + (st.business || ''), 'LOCATION:' + (st.address || ''), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      U.download('booking-' + b.code + '.ics', text, 'text/calendar;charset=utf-8');
    });
  }

  document.addEventListener('click', (e) => {
    const sv = e.target.closest('[data-svc]');
    if (sv) { state.serviceId = sv.dataset.svc; state.time = ''; render(); return; }
    const d = e.target.closest('[data-day]');
    if (d) { state.date = d.dataset.day; state.time = ''; render(); return; }
    const s = e.target.closest('[data-slot]');
    if (s) { state.time = s.dataset.slot; render(); const n = $('#c-name'); if (n) n.focus(); return; }
    if (e.target.closest('[data-confirm]')) { book(); }
  });

  render();
})();
