/* ==========================================================================
   مواعيد — نظام حجز مواعيد بدون سيرفر
   كل البيانات محفوظة في متصفح الجهاز (localStorage). لا يوجد أي اتصال خارجي.
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const U = IB;
  const { $, esc } = U;

  /* ---------------- بيانات ---------------- */
  const KEY = 'mawaeed-booking';
  const STATUS = {
    confirmed: { label: 'مؤكد', cls: 'info' },
    done: { label: 'تم', cls: 'good' },
    cancelled: { label: 'ملغي', cls: 'muted' },
    noshow: { label: 'لم يحضر', cls: 'bad' }
  };
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  function seed() {
    const today = U.todayISO();
    const svc = [
      { id: 'svc-kashf', name: 'كشف واستشارة', duration: 30, price: 200, active: true, color: 'teal' },
      { id: 'svc-tanzif', name: 'تنظيف وتلميع', duration: 45, price: 450, active: true, color: 'violet' },
      { id: 'svc-hashw', name: 'حشو تجميلي', duration: 60, price: 700, active: true, color: 'blue' },
      { id: 'svc-mutaba', name: 'متابعة', duration: 20, price: 100, active: true, color: 'gold' }
    ];
    const mk = (date, time, serviceId, customer, phone, status, notes) => ({
      id: U.uid('bk'), code: Math.random().toString(36).slice(2, 7).toUpperCase(),
      serviceId, date, time, duration: (svc.find((s) => s.id === serviceId) || svc[0]).duration,
      customer, phone, status: status || 'confirmed', notes: notes || '', source: 'admin', createdAt: new Date().toISOString()
    });
    const bookings = [
      mk(today, '10:00', 'svc-kashf', 'أحمد سعيد', '01001234567', 'confirmed', 'حساسية في الضرس الأيمن'),
      mk(today, '11:30', 'svc-tanzif', 'منى إبراهيم', '01112223344', 'confirmed', ''),
      mk(today, '13:00', 'svc-hashw', 'محمود عبد الله', '01223334455', 'done', 'حشو ضرس علوي'),
      mk(today, '17:30', 'svc-mutaba', 'سارة حسن', '01098765432', 'confirmed', ''),
      mk(U.addDays(today, 1), '10:30', 'svc-kashf', 'كريم فؤاد', '01234567890', 'confirmed', 'أول زيارة'),
      mk(U.addDays(today, 1), '12:00', 'svc-tanzif', 'هدى مصطفى', '01155667788', 'confirmed', ''),
      mk(U.addDays(today, 2), '18:00', 'svc-kashf', 'ياسمين علي', '01066554433', 'confirmed', ''),
      mk(U.addDays(today, -1), '11:00', 'svc-kashf', 'عمرو خالد', '01033445566', 'done', ''),
      mk(U.addDays(today, -1), '16:00', 'svc-hashw', 'نادية سمير', '01277889900', 'done', ''),
      mk(U.addDays(today, -2), '12:30', 'svc-mutaba', 'طارق منير', '01199887766', 'noshow', '')
    ];
    const hours = {};
    for (let d = 0; d < 7; d++) hours[d] = d === 5 ? [] : [['10:00', '14:00'], ['17:00', '21:00']];
    return {
      settings: {
        business: 'عيادة سمايل كلينك', phone: '01000000000', address: 'شارع التحرير، الجيزة',
        currency: CFG.currency || 'ج.م', step: 15, buffer: 0, hours,
        onlineEnabled: true, note: 'يرجى الحضور قبل الموعد بخمس دقائق.',
        waTemplate: 'مرحبًا {name}، موعدك في {business} يوم {date} الساعة {time} لـ{service}. لو محتاج تغيير الموعد كلمنا على {phone}.'
      },
      services: svc,
      bookings,
      counter: 1
    };
  }

  const db = U.Store(KEY, seed());
  const S = () => db.get().settings;
  const services = () => db.get().services;
  const bookings = () => db.get().bookings;
  const cur = () => S().currency || 'ج.م';

  /* ---------------- أدوات وقت ---------------- */
  const toMin = (t) => { const p = String(t || '0:0').split(':').map(Number); return (p[0] || 0) * 60 + (p[1] || 0); };
  const toTime = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const weekday = (iso) => new Date(iso + 'T00:00:00').getDay();
  const active = (b) => b.status === 'confirmed' || b.status === 'done';

  function slotsFor(dateISO, service, ignoreId) {
    const st = S();
    const ranges = (st.hours || {})[weekday(dateISO)] || [];
    if (!ranges.length) return [];
    const dur = Number(service.duration) || 30;
    const step = Number(st.step) || 15;
    const buf = Number(st.buffer) || 0;
    const taken = bookings().filter((b) => b.date === dateISO && active(b) && b.id !== ignoreId);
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

  function serviceById(id) { return services().find((s) => s.id === id) || { name: 'خدمة محذوفة', duration: 30, price: 0 }; }

  /** أول يوم فيه أوقات متاحة (لأن اليوم قد يكون انتهى أو مغلقًا) */
  function firstOpenDate(service) {
    const today = U.todayISO();
    for (let i = 0; i < 14; i++) { const d = U.addDays(today, i); if (slotsFor(d, service).length) return d; }
    return today;
  }
  function freshForm(serviceId) {
    const sid = serviceId || (services().find((s) => s.active) || services()[0] || {}).id;
    return { serviceId: sid, date: firstOpenDate(serviceById(sid)), time: '', custom: false, editId: null };
  }
  function bookingCode() { return Math.random().toString(36).slice(2, 7).toUpperCase(); }

  /* ---------------- التنقل ---------------- */
  const NAV = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: '◈', title: 'لوحة التحكم' },
    { id: 'new', label: 'حجز جديد', icon: '＋', title: 'حجز موعد جديد' },
    { id: 'list', label: 'المواعيد', icon: '☰', title: 'كل المواعيد' },
    { id: 'services', label: 'الخدمات', icon: '✦', title: 'الخدمات والأسعار' },
    { id: 'online', label: 'الحجز أونلاين', icon: '⇗', title: 'صفحة الحجز للعملاء' },
    { id: 'settings', label: 'الإعدادات', icon: '⚙', title: 'الإعدادات' }
  ];
  let view = 'dashboard';

  function buildNav() {
    $('#nav').innerHTML = NAV.map((n) =>
      '<button class="nav-item" data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>'
    ).join('');
    $('#bottomnav').innerHTML = NAV.slice(0, 5).map((n) =>
      '<button data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>'
    ).join('');
  }
  function markNav() {
    U.$$('[data-go]').forEach((b) => b.classList.toggle('active', b.dataset.go === view));
  }

  function go(v) {
    view = v;
    const item = NAV.find((n) => n.id === v) || NAV[0];
    $('#viewTitle').textContent = item.title;
    $('#viewSub').textContent = S().business + ' · ' + U.fmtDateLong(U.todayISO());
    markNav();
    render();
    window.scrollTo({ top: 0 });
  }

  function render() {
    const el = $('#view');
    if (view === 'dashboard') el.innerHTML = viewDashboard();
    else if (view === 'new') el.innerHTML = viewNew();
    else if (view === 'list') el.innerHTML = viewList();
    else if (view === 'services') el.innerHTML = viewServices();
    else if (view === 'online') el.innerHTML = viewOnline();
    else if (view === 'settings') el.innerHTML = viewSettings();
    afterRender();
  }

  /* ---------------- لوحة التحكم ---------------- */
  function statCard(k, v, d, cls) {
    return '<div class="stat ' + (cls || '') + '"><div class="k">' + esc(k) + '</div><div class="v">' + v + '</div><div class="d">' + esc(d || '') + '</div></div>';
  }

  function viewDashboard() {
    const today = U.todayISO();
    const todays = U.sortBy(bookings().filter((b) => b.date === today), 'time');
    const upcoming = bookings().filter((b) => b.date >= today && active(b));
    const expected = U.sum(todays.filter((b) => active(b)), (b) => serviceById(b.serviceId).price);
    const week = bookings().filter((b) => b.date >= today && b.date <= U.addDays(today, 6) && active(b));
    const last30 = bookings().filter((b) => b.date >= U.addDays(today, -30) && (b.status === 'done' || b.status === 'noshow'));
    const rate = last30.length ? Math.round((last30.filter((b) => b.status === 'done').length / last30.length) * 100) : 0;
    const next = U.sortBy(upcoming.filter((b) => b.date === today && toMin(b.time) >= nowMin()), 'time')[0] ||
      U.sortBy(upcoming.filter((b) => b.date > today), (b) => b.date + b.time)[0];

    const bars = [];
    for (let i = 0; i < 7; i++) {
      const d = U.addDays(today, i);
      bars.push({ d, n: bookings().filter((b) => b.date === d && active(b)).length });
    }
    const maxBar = Math.max(1, ...bars.map((b) => b.n));

    const rows = todays.length ? todays.map(bookingRow).join('') :
      '<div class="empty"><span class="e-ico">◇</span>لا مواعيد اليوم. ابدأ بحجز جديد.</div>';

    return '' +
      '<div class="hero mb">' +
        '<div class="row between">' +
          '<div><h2>أهلاً، ' + esc(S().business) + '</h2>' +
          '<div class="sub">' + U.fmtDateLong(today) + ' · ' + (todays.filter(active).length) + ' موعد اليوم</div></div>' +
          '<button class="btn primary" data-act="new">+ حجز موعد</button>' +
        '</div>' +
        (next ? '<div class="row mt" style="gap:8px"><span class="badge acc">الموعد القادم</span>' +
          '<b>' + esc(next.customer) + '</b> · ' + esc(serviceById(next.serviceId).name) + ' · ' +
          (next.date === today ? 'اليوم' : U.fmtDate(next.date)) + ' ' + U.timeAr(next.time) + '</div>' : '') +
      '</div>' +
      '<div class="grid g4 mb">' +
        statCard('مواعيد اليوم', String(todays.filter(active).length), 'منها ' + todays.filter((b) => b.status === 'done').length + ' تم', 'accent') +
        statCard('إيراد اليوم المتوقع', U.money(expected, cur()), 'من المواعيد المؤكدة والمنتهية') +
        statCard('حجوزات 7 أيام', String(week.length), 'قادمة هذا الأسبوع') +
        statCard('نسبة الحضور', rate + '%', 'آخر 30 يومًا') +
      '</div>' +
      '<div class="grid g2">' +
        '<div class="card"><div class="card-h"><h3>مواعيد اليوم</h3><button class="btn sm ghost" data-act="print-day">طباعة اليوم</button></div>' +
          '<div class="list">' + rows + '</div></div>' +
        '<div class="card"><div class="card-h"><h3>الأسبوع القادم</h3><span class="small muted">عدد الحجوزات</span></div>' +
          '<div class="bars">' + bars.map((b) => '<div class="b"><i style="height:' + Math.round((b.n / maxBar) * 88) + '%"></i><span>' + U.dayName(b.d).replace('ال', '') + '</span><span class="bold">' + b.n + '</span></div>').join('') + '</div>' +
          '<div class="divider"></div>' +
          '<div class="legend"><span>مؤكد <b>' + bookings().filter((b) => b.date >= today && b.status === 'confirmed').length + '</b></span>' +
          '<span>تم <b>' + bookings().filter((b) => b.date >= today && b.status === 'done').length + '</b></span>' +
          '<span>ملغي <b>' + bookings().filter((b) => b.date >= today && b.status === 'cancelled').length + '</b></span></div>' +
        '</div>' +
      '</div>';
  }

  function bookingRow(b) {
    const s = serviceById(b.serviceId);
    return '<div class="bk-row" data-bk="' + b.id + '">' +
      '<div class="bk-time">' + U.timeAr(b.time) + '</div>' +
      '<div class="bk-main"><div class="n">' + esc(b.customer) + ' <span class="badge ' + STATUS[b.status].cls + '">' + STATUS[b.status].label + '</span></div>' +
      '<div class="m">' + esc(s.name) + ' · ' + U.money(s.price, cur()) + ' · ' + esc(b.phone) + '</div></div>' +
      '<div class="t-actions no-print">' +
        (b.status === 'confirmed' ? '<button class="btn sm ok" data-act="done" data-id="' + b.id + '">تم</button>' : '') +
        '<button class="btn sm ghost" data-act="wa" data-id="' + b.id + '">واتساب</button>' +
        '<button class="btn sm ghost" data-act="edit" data-id="' + b.id + '">تعديل</button>' +
      '</div></div>';
  }

  /* ---------------- حجز جديد ---------------- */
  let form = { serviceId: null, date: U.todayISO(), time: '', custom: false, editId: null };

  function viewNew() {
    const st = S();
    if (!form.serviceId) form.serviceId = (services().find((s) => s.active) || services()[0] || {}).id;
    const svc = serviceById(form.serviceId);
    const slots = slotsFor(form.date, svc, form.editId);
    const dayBookings = U.sortBy(bookings().filter((b) => b.date === form.date && active(b)), 'time');
    const days = [];
    for (let i = 0; i < 10; i++) days.push(U.addDays(U.todayISO(), i));
    const editing = form.editId ? bookings().find((b) => b.id === form.editId) : null;

    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>' + (editing ? 'تعديل موعد' : 'حجز موعد جديد') + '</h3>' +
        (editing ? '<button class="btn sm ghost" data-act="cancel-edit">إلغاء التعديل</button>' : '') + '</div>' +
        '<div class="col">' +
          '<div class="field"><label>الخدمة</label><select id="f-service">' +
            services().filter((s) => s.active || s.id === form.serviceId).map((s) =>
              '<option value="' + s.id + '"' + (s.id === form.serviceId ? ' selected' : '') + '>' + esc(s.name) + ' — ' + s.duration + ' دقيقة — ' + U.money(s.price, cur()) + '</option>').join('') +
          '</select></div>' +
          '<div class="field"><label>اليوم</label><div class="daychips" id="daychips">' +
            days.map((d) => '<button class="daychip' + (d === form.date ? ' active' : '') + '" data-day="' + d + '">' +
              '<div class="d">' + U.dayName(d) + '</div><div class="n">' + U.fmtDate(d).slice(0, 5) + '</div></button>').join('') +
          '</div></div>' +
          '<div class="field"><label>الوقت المتاح <span class="hint">(' + slots.length + ' ميعاد)</span></label>' +
            (slots.length ? '<div class="slots" id="slots">' + slots.map((t) =>
              '<button class="slot' + (t === form.time ? ' active' : '') + '" data-slot="' + t + '">' + U.timeAr(t) + '</button>').join('') + '</div>' :
              '<div class="empty">لا أوقات متاحة في هذا اليوم. جرّب يومًا آخر أو أضف فترة عمل من الإعدادات.</div>') +
            '<label class="check mt-s"><input type="checkbox" id="f-custom"' + (form.custom ? ' checked' : '') + '> وقت مخصص (خارج ساعات العمل)</label>' +
            (form.custom ? '<input type="time" id="f-time" value="' + esc(form.time || '12:00') + '">' : '') +
          '</div>' +
          '<div class="form-grid">' +
            '<div class="field"><label>اسم العميل</label><input type="text" id="f-name" placeholder="مثال: أحمد سعيد" value="' + esc(editing ? editing.customer : '') + '"></div>' +
            '<div class="field"><label>رقم الموبايل</label><input type="tel" id="f-phone" placeholder="01xxxxxxxxx" value="' + esc(editing ? editing.phone : '') + '"></div>' +
            '<div class="field full"><label>ملاحظات</label><textarea id="f-notes" placeholder="اختياري">' + esc(editing ? editing.notes : '') + '</textarea></div>' +
          '</div>' +
          '<button class="btn primary lg block" data-act="save">' + (editing ? 'حفظ التعديل' : 'تأكيد الحجز') + '</button>' +
        '</div></div>' +
      '<div class="card"><div class="card-h"><h3>' + U.fmtDateLong(form.date) + '</h3><span class="badge muted">' + dayBookings.length + ' محجوز</span></div>' +
        '<div class="list">' + (dayBookings.length ? dayBookings.map((b) =>
          '<div class="list-item"><div class="avatar">' + esc(U.initials(b.customer)) + '</div>' +
          '<div style="flex:1"><div class="bold">' + U.timeAr(b.time) + ' · ' + esc(b.customer) + '</div>' +
          '<div class="small muted">' + esc(serviceById(b.serviceId).name) + '</div></div>' +
          '<span class="badge ' + STATUS[b.status].cls + '">' + STATUS[b.status].label + '</span></div>').join('') :
          '<div class="empty">اليوم فاضي</div>') + '</div>' +
        '<div class="divider"></div>' +
        '<div class="small muted">ساعات العمل: ' + ((S().hours[weekday(form.date)] || []).map((r) => U.timeAr(r[0]) + ' - ' + U.timeAr(r[1])).join(' / ') || 'مغلق') + '</div>' +
      '</div></div>';
  }

  function saveBooking() {
    const name = ($('#f-name') || {}).value ? $('#f-name').value.trim() : '';
    const phone = ($('#f-phone') || {}).value ? $('#f-phone').value.trim() : '';
    const notes = ($('#f-notes') || {}).value || '';
    if (!form.time) { U.toast('اختر وقت الموعد', 'warn'); return; }
    if (name.length < 2) { U.toast('اكتب اسم العميل', 'warn'); return; }
    if (U.digits(phone).length < 8) { U.toast('رقم الموبايل غير صحيح', 'warn'); return; }
    const svc = serviceById(form.serviceId);
    const data = db.get();
    if (form.editId) {
      const b = data.bookings.find((x) => x.id === form.editId);
      Object.assign(b, { serviceId: svc.id, date: form.date, time: form.time, duration: svc.duration, customer: name, phone, notes });
      db.save(); U.toast('تم تعديل الموعد', 'good');
    } else {
      const clash = data.bookings.some((b) => b.date === form.date && active(b) &&
        toMin(b.time) < toMin(form.time) + svc.duration && toMin(form.time) < toMin(b.time) + (Number(b.duration) || 30));
      if (clash && !form.custom) { U.toast('الوقت محجوز بالفعل. اختر وقتًا آخر.', 'bad'); return; }
      data.bookings.push({
        id: U.uid('bk'), code: bookingCode(), serviceId: svc.id, date: form.date, time: form.time,
        duration: svc.duration, customer: name, phone, notes, status: 'confirmed', source: 'admin',
        createdAt: new Date().toISOString()
      });
      db.save(); U.toast('تم تأكيد الحجز', 'good');
      const last = db.get().bookings[db.get().bookings.length - 1];
      showConfirmation(last);
    }
    form = { serviceId: svc.id, date: form.date, time: '', custom: false, editId: null };
    go('list');
  }

  function showConfirmation(b) {
    const s = serviceById(b.serviceId);
    const st = S();
    const msg = (st.waTemplate || '')
      .replace('{name}', b.customer).replace('{business}', st.business)
      .replace('{date}', U.fmtDateLong(b.date)).replace('{time}', U.timeAr(b.time))
      .replace('{service}', s.name).replace('{phone}', st.phone);
    const m = U.modal(
      '<div class="center"><div class="badge good mb">تم الحجز</div>' +
      '<h3>' + esc(b.customer) + '</h3>' +
      '<div class="muted mt-s">' + esc(s.name) + '</div>' +
      '<div class="bold mt-s" style="font-size:18px">' + U.fmtDateLong(b.date) + ' — ' + U.timeAr(b.time) + '</div>' +
      '<div class="mt small muted">كود الحجز: <b class="num">' + b.code + '</b></div></div>' +
      '<div class="divider"></div>' +
      '<div class="row"><a class="btn ok" target="_blank" rel="noopener" href="' + U.waLink(b.phone, msg) + '">إرسال تأكيد واتساب</a>' +
      '<button class="btn ghost" data-ics>إضافة للتقويم (.ics)</button>' +
      '<button class="btn ghost" data-copy>نسخ الرسالة</button></div>',
      { title: 'تأكيد الحجز' });
    m.el.querySelector('[data-ics]').addEventListener('click', () => downloadICS(b));
    m.el.querySelector('[data-copy]').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(msg); U.toast('تم نسخ الرسالة', 'good'); } catch (e) { U.toast('انسخ الرسالة يدويًا', 'warn'); }
    });
  }

  function downloadICS(b) {
    const s = serviceById(b.serviceId);
    const dt = b.date.replace(/-/g, '');
    const start = dt + 'T' + b.time.replace(':', '') + '00';
    const endM = toMin(b.time) + (Number(b.duration) || 30);
    const end = dt + 'T' + toTime(endM).replace(':', '') + '00';
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mawaeed//AR//', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:' + b.id + '@mawaeed', 'DTSTAMP:' + start, 'DTSTART:' + start, 'DTEND:' + end,
      'SUMMARY:' + s.name + ' - ' + S().business, 'DESCRIPTION:' + (b.customer + ' ' + b.phone).replace(/[,;]/g, ' '),
      'LOCATION:' + S().address, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    U.download('booking-' + b.code + '.ics', ics, 'text/calendar;charset=utf-8');
  }

  /* ---------------- قائمة المواعيد ---------------- */
  let listFilter = { q: '', status: 'all', range: 'upcoming' };

  function viewList() {
    const today = U.todayISO();
    let rows = bookings().slice();
    if (listFilter.range === 'today') rows = rows.filter((b) => b.date === today);
    else if (listFilter.range === 'upcoming') rows = rows.filter((b) => b.date >= today);
    else if (listFilter.range === 'past') rows = rows.filter((b) => b.date < today);
    if (listFilter.status !== 'all') rows = rows.filter((b) => b.status === listFilter.status);
    if (listFilter.q) {
      const q = listFilter.q.toLowerCase();
      rows = rows.filter((b) => (b.customer + ' ' + b.phone + ' ' + b.code).toLowerCase().includes(q));
    }
    rows = U.sortBy(rows, (b) => b.date + ' ' + b.time, listFilter.range === 'past' ? 'desc' : 'asc');

    return '<div class="toolbar">' +
      '<div class="search"><input type="search" id="l-q" placeholder="ابحث بالاسم أو الموبايل أو الكود" value="' + esc(listFilter.q) + '"></div>' +
      '<select id="l-range" style="max-width:170px">' +
        ['upcoming|القادمة', 'today|اليوم', 'past|السابقة', 'all|الكل'].map((o) => {
          const v = o.split('|')[0];
          return '<option value="' + v + '"' + (listFilter.range === v ? ' selected' : '') + '>' + o.split('|')[1] + '</option>';
        }).join('') + '</select>' +
      '<select id="l-status" style="max-width:170px">' +
        '<option value="all"' + (listFilter.status === 'all' ? ' selected' : '') + '>كل الحالات</option>' +
        Object.keys(STATUS).map((k) => '<option value="' + k + '"' + (listFilter.status === k ? ' selected' : '') + '>' + STATUS[k].label + '</option>').join('') +
      '</select>' +
      '<div class="spacer"></div>' +
      '<button class="btn sm ghost" data-act="export-csv">تصدير CSV</button>' +
      '<button class="btn sm primary" data-act="new">+ حجز</button>' +
    '</div>' +
    '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr>' +
      '<th>التاريخ</th><th>الوقت</th><th>العميل</th><th>الخدمة</th><th>السعر</th><th>الحالة</th><th></th>' +
    '</tr></thead><tbody>' +
      (rows.length ? rows.map((b) => {
        const s = serviceById(b.serviceId);
        return '<tr><td class="nowrap">' + U.fmtDate(b.date) + '<div class="tiny muted">' + U.dayName(b.date) + '</div></td>' +
          '<td class="nowrap num">' + U.timeAr(b.time) + '</td>' +
          '<td><div class="bold">' + esc(b.customer) + '</div><div class="tiny muted num">' + esc(b.phone) + '</div></td>' +
          '<td>' + esc(s.name) + '</td>' +
          '<td class="nowrap">' + U.money(s.price, cur()) + '</td>' +
          '<td><span class="badge ' + STATUS[b.status].cls + '">' + STATUS[b.status].label + '</span></td>' +
          '<td><div class="t-actions">' +
            (b.status === 'confirmed' ? '<button class="btn sm ok" data-act="done" data-id="' + b.id + '">تم</button>' +
              '<button class="btn sm ghost" data-act="noshow" data-id="' + b.id + '">لم يحضر</button>' : '') +
            '<button class="btn sm ghost" data-act="wa" data-id="' + b.id + '">واتساب</button>' +
            '<button class="btn sm ghost" data-act="edit" data-id="' + b.id + '">تعديل</button>' +
            '<button class="btn sm danger" data-act="del" data-id="' + b.id + '">حذف</button>' +
          '</div></td></tr>';
      }).join('') : '<tr><td colspan="7"><div class="empty"><span class="e-ico">◇</span>لا توجد مواعيد مطابقة</div></td></tr>') +
    '</tbody></table></div></div>' +
    '<div class="row mt small muted"><span>إجمالي: <b>' + rows.length + '</b></span>' +
    '<span>قيمة المواعيد: <b>' + U.money(U.sum(rows.filter(active), (b) => serviceById(b.serviceId).price), cur()) + '</b></span></div>';
  }

  /* ---------------- الخدمات ---------------- */
  function viewServices() {
    return '<div class="toolbar"><div class="spacer"></div><button class="btn primary" data-act="svc-new">+ خدمة جديدة</button></div>' +
      '<div class="grid auto">' + services().map((s) =>
        '<div class="card"><div class="card-h"><h3>' + esc(s.name) + '</h3>' +
          (s.active ? '<span class="badge good">مفعّلة</span>' : '<span class="badge muted">موقوفة</span>') + '</div>' +
        '<div class="kv"><span class="k">المدة</span><span class="v">' + s.duration + ' دقيقة</span></div>' +
        '<div class="kv"><span class="k">السعر</span><span class="v">' + U.money(s.price, cur()) + '</span></div>' +
        '<div class="row mt">' +
          '<button class="btn sm ghost" data-act="svc-edit" data-id="' + s.id + '">تعديل</button>' +
          '<button class="btn sm ghost" data-act="svc-toggle" data-id="' + s.id + '">' + (s.active ? 'إيقاف' : 'تفعيل') + '</button>' +
          '<button class="btn sm danger" data-act="svc-del" data-id="' + s.id + '">حذف</button>' +
        '</div></div>').join('') + '</div>';
  }

  function serviceForm(id) {
    const s = id ? services().find((x) => x.id === id) : { name: '', duration: 30, price: 0, active: true };
    const m = U.modal(
      '<div class="col">' +
      '<div class="field"><label>اسم الخدمة</label><input id="s-name" value="' + esc(s.name) + '" placeholder="مثال: كشف واستشارة"></div>' +
      '<div class="form-grid">' +
        '<div class="field"><label>المدة (دقيقة)</label><input id="s-dur" type="number" min="5" step="5" value="' + s.duration + '"></div>' +
        '<div class="field"><label>السعر</label><input id="s-price" type="number" min="0" step="10" value="' + s.price + '"></div>' +
      '</div></div>',
      { title: id ? 'تعديل خدمة' : 'خدمة جديدة', footer: '<button class="btn primary" data-save>حفظ</button><button class="btn ghost" data-close>إلغاء</button>' });
    m.el.querySelector('[data-save]').addEventListener('click', () => {
      const name = m.el.querySelector('#s-name').value.trim();
      if (!name) { U.toast('اكتب اسم الخدمة', 'warn'); return; }
      const data = db.get();
      const obj = { name, duration: Number(m.el.querySelector('#s-dur').value) || 30, price: Number(m.el.querySelector('#s-price').value) || 0, active: true };
      if (id) Object.assign(data.services.find((x) => x.id === id), obj);
      else data.services.push(Object.assign({ id: U.uid('svc') }, obj));
      db.save(); m.close(); render(); U.toast('تم الحفظ', 'good');
    });
  }

  /* ---------------- الحجز أونلاين ---------------- */
  function viewOnline() {
    const st = S();
    const link = location.origin + location.pathname.replace(/[^/]*$/, '') + 'book.html';
    let qr = '';
    try {
      const q = qrcode(0, 'M'); q.addData(link); q.make();
      qr = q.createImgTag(6, 8);
    } catch (e) { qr = ''; }
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card glow"><div class="card-h"><h3>صفحة الحجز للعملاء</h3>' +
        '<span class="badge ' + (st.onlineEnabled ? 'good' : 'muted') + '">' + (st.onlineEnabled ? 'مفتوحة' : 'مغلقة') + '</span></div>' +
        '<p class="small muted">اعرض الرابط على العملاء أو اطبعه على كارت/ستيكر. العميل يختار الخدمة والوقت المتاح، والحجز يظهر عندك فورًا في نفس الجهاز أو المتصفح.</p>' +
        '<div class="field mt"><label>الرابط</label><input id="online-link" readonly value="' + esc(link) + '"></div>' +
        '<div class="row mt"><button class="btn primary" data-act="copy-link">نسخ الرابط</button>' +
        '<a class="btn ghost" href="book.html" target="_blank" rel="noopener">فتح الصفحة</a>' +
        '<button class="btn ghost" data-act="toggle-online">' + (st.onlineEnabled ? 'إغلاق الحجز' : 'فتح الحجز') + '</button></div>' +
        '<div class="divider"></div>' +
        '<div class="small muted">ملاحظة مهمة: الصفحة تقرأ نفس البيانات المحفوظة في هذا المتصفح. لو فتح العميل الرابط من جهازه، الحجز لا يصل تلقائيًا — راجع ملف الدوكيومنتيشن (docs/INSTALL.md) للطرق المتاحة (مشاركة الجهاز، أو تصدير/استيراد النسخة الاحتياطية).</div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h3>كود QR للحجز</h3></div>' +
        '<div class="center">' + (qr ? '<div class="qr-box">' + qr + '</div>' : '<div class="empty">تعذر توليد الكود</div>') + '</div>' +
        '<div class="row mt" style="justify-content:center"><button class="btn ghost" data-act="print-qr">طباعة الاستيكر</button></div>' +
      '</div></div>';
  }

  /* ---------------- الإعدادات ---------------- */
  function viewSettings() {
    const st = S();
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>بيانات النشاط</h3></div>' +
        '<div class="col">' +
          '<div class="field"><label>اسم النشاط</label><input id="set-business" value="' + esc(st.business) + '"></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label>الهاتف</label><input id="set-phone" value="' + esc(st.phone) + '"></div>' +
            '<div class="field"><label>العملة</label><input id="set-currency" value="' + esc(st.currency) + '"></div>' +
          '</div>' +
          '<div class="field"><label>العنوان</label><input id="set-address" value="' + esc(st.address) + '"></div>' +
          '<div class="field"><label>ملاحظة تظهر للعميل</label><input id="set-note" value="' + esc(st.note) + '"></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label>خطوة المواعيد (دقيقة)</label><select id="set-step">' +
              [10, 15, 20, 30, 60].map((v) => '<option value="' + v + '"' + (Number(st.step) === v ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></div>' +
            '<div class="field"><label>فاصل بين المواعيد (دقيقة)</label><input id="set-buffer" type="number" min="0" step="5" value="' + st.buffer + '"></div>' +
          '</div>' +
          '<div class="field"><label>نص رسالة واتساب</label><textarea id="set-wa">' + esc(st.waTemplate) + '</textarea>' +
            '<span class="hint">المتغيرات: {name} {business} {date} {time} {service} {phone}</span></div>' +
          '<button class="btn primary" data-act="save-settings">حفظ الإعدادات</button>' +
        '</div></div>' +
      '<div class="card"><div class="card-h"><h3>ساعات العمل</h3><span class="small muted">اترك اليوم بلا فترات = مغلق</span></div>' +
        '<div id="hours">' + DAYS.map((d, i) => {
          const ranges = st.hours[i] || [];
          return '<div class="hours-row" data-day="' + i + '"><div class="bold">' + d + '</div>' +
            '<div class="rng">' + (ranges.length ? ranges.map((r, j) =>
              '<input type="time" class="h-from" data-day="' + i + '" data-i="' + j + '" value="' + r[0] + '">' +
              '<span class="muted">-</span>' +
              '<input type="time" class="h-to" data-day="' + i + '" data-i="' + j + '" value="' + r[1] + '">').join('') :
              '<span class="muted small">مغلق</span>') + '</div>' +
            '<div class="row" style="gap:4px">' +
              '<button class="btn sm ghost" data-act="add-range" data-day="' + i + '">+ فترة</button>' +
              (ranges.length ? '<button class="btn sm ghost" data-act="del-range" data-day="' + i + '">−</button>' : '') +
            '</div></div>';
        }).join('') + '</div>' +
        '<button class="btn primary mt" data-act="save-hours">حفظ ساعات العمل</button>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h3>النسخ الاحتياطي والبيانات</h3></div>' +
        '<div class="row">' +
          '<button class="btn ghost" data-act="backup">تنزيل نسخة احتياطية</button>' +
          '<label class="btn ghost" style="cursor:pointer">استعادة نسخة<input type="file" id="restore" accept="application/json" hidden></label>' +
          '<button class="btn ghost" data-act="csv">تصدير المواعيد CSV</button>' +
        '</div>' +
        '<div class="divider"></div>' +
        '<div class="row"><button class="btn danger" data-act="reset-demo">إعادة بيانات العرض</button>' +
          '<button class="btn danger" data-act="wipe">حذف كل البيانات والبدء فارغًا</button></div>' +
        '<div class="small muted mt-s">البيانات محفوظة في هذا المتصفح فقط. اعمل نسخة احتياطية قبل أي تنظيف للمتصفح أو تغيير الجهاز.</div>' +
      '</div></div>';
  }

  /* ---------------- الأحداث ---------------- */
  function afterRender() {
    if (view === 'new') {
      const sel = $('#f-service'); if (sel) sel.addEventListener('change', () => {
        form.serviceId = sel.value; form.time = '';
        if (!slotsFor(form.date, serviceById(form.serviceId)).length) form.date = firstOpenDate(serviceById(form.serviceId));
        render();
      });
      U.$$('[data-day]').forEach((b) => b.addEventListener('click', () => { form.date = b.dataset.day; form.time = ''; render(); }));
      U.$$('[data-slot]').forEach((b) => b.addEventListener('click', () => { form.time = b.dataset.slot; U.$$('[data-slot]').forEach((x) => x.classList.remove('active')); b.classList.add('active'); }));
      const c = $('#f-custom'); if (c) c.addEventListener('change', () => { form.custom = c.checked; render(); });
      const t = $('#f-time'); if (t) t.addEventListener('change', () => { form.time = t.value; });
    }
    if (view === 'list') {
      const q = $('#l-q');
      if (q) q.addEventListener('input', U.debounce(() => { listFilter.q = q.value; render(); const n = $('#l-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 260));
      const r = $('#l-range'); if (r) r.addEventListener('change', () => { listFilter.range = r.value; render(); });
      const s = $('#l-status'); if (s) s.addEventListener('change', () => { listFilter.status = s.value; render(); });
    }
    if (view === 'settings') {
      const r = $('#restore');
      if (r) r.addEventListener('change', () => {
        const f = r.files[0]; if (!f) return;
        const fr = new FileReader();
        fr.onload = () => { try { db.importJSON(String(fr.result)); U.toast('تم استعادة النسخة', 'good'); go('dashboard'); } catch (e) { U.toast('ملف غير صالح', 'bad'); } };
        fr.readAsText(f);
      });
    }
  }

  document.addEventListener('click', async (e) => {
    const goBtn = e.target.closest('[data-go]');
    if (goBtn) { go(goBtn.dataset.go); return; }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act, id = btn.dataset.id;
    if (act === 'new') { form = freshForm(form.serviceId); go('new'); return; }
    if (act === 'save') { saveBooking(); return; }
    if (act === 'edit') {
      const b = bookings().find((x) => x.id === id);
      form = { serviceId: b.serviceId, date: b.date, time: b.time, custom: false, editId: b.id };
      go('new'); return;
    }
    if (act === 'cancel-edit') { form = { serviceId: form.serviceId, date: form.date, time: '', custom: false, editId: null }; render(); return; }
    if (act === 'done' || act === 'noshow' || act === 'cancelled') {
      const b = bookings().find((x) => x.id === id);
      b.status = act === 'done' ? 'done' : act === 'noshow' ? 'noshow' : 'cancelled';
      db.save(); U.toast('تم تحديث الحالة', 'good'); render(); return;
    }
    if (act === 'del') {
      if (!(await U.confirm('حذف هذا الموعد نهائيًا؟', { ok: 'حذف' }))) return;
      db.get().bookings = bookings().filter((x) => x.id !== id); db.save(); render(); U.toast('تم الحذف'); return;
    }
    if (act === 'wa') {
      const b = bookings().find((x) => x.id === id);
      const s = serviceById(b.serviceId), st = S();
      const msg = (st.waTemplate || '').replace('{name}', b.customer).replace('{business}', st.business)
        .replace('{date}', U.fmtDateLong(b.date)).replace('{time}', U.timeAr(b.time)).replace('{service}', s.name).replace('{phone}', st.phone);
      window.open(U.waLink(b.phone, msg), '_blank', 'noopener'); return;
    }
    if (act === 'print-day') {
      const today = U.todayISO();
      const rows = U.sortBy(bookings().filter((b) => b.date === today && active(b)), 'time');
      U.printSection('<div class="sheet"><h2 style="margin:0 0 4px">' + esc(S().business) + '</h2>' +
        '<div style="color:#555;margin-bottom:14px">جدول مواعيد ' + U.fmtDateLong(today) + '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr>' +
        ['الوقت', 'العميل', 'الخدمة', 'الموبايل', 'الحالة', 'توقيع'].map((h) => '<th style="border:1px solid #bbb;padding:6px;background:#f1f1f1;text-align:right">' + h + '</th>').join('') +
        '</tr></thead><tbody>' + rows.map((b) => '<tr>' +
          ['<b>' + U.timeAr(b.time) + '</b>', esc(b.customer), esc(serviceById(b.serviceId).name), '<span dir="ltr">' + esc(b.phone) + '</span>', STATUS[b.status].label, ''].map((c) => '<td style="border:1px solid #bbb;padding:8px">' + c + '</td>').join('') +
          '</tr>').join('') + '</tbody></table></div>', { title: 'مواعيد اليوم' });
      return;
    }
    if (act === 'export-csv') {
      const rows = [['الكود', 'التاريخ', 'الوقت', 'العميل', 'الموبايل', 'الخدمة', 'السعر', 'الحالة', 'ملاحظات']];
      bookings().forEach((b) => rows.push([b.code, b.date, b.time, b.customer, b.phone, serviceById(b.serviceId).name, serviceById(b.serviceId).price, STATUS[b.status].label, b.notes]));
      U.csv(rows, 'bookings.csv'); return;
    }
    if (act === 'svc-new') { serviceForm(null); return; }
    if (act === 'svc-edit') { serviceForm(id); return; }
    if (act === 'svc-toggle') { const s = services().find((x) => x.id === id); s.active = !s.active; db.save(); render(); return; }
    if (act === 'svc-del') {
      if (bookings().some((b) => b.serviceId === id)) { U.toast('الخدمة مرتبطة بمواعيد. أوقفها بدل حذفها.', 'warn'); return; }
      if (!(await U.confirm('حذف الخدمة؟', { ok: 'حذف' }))) return;
      db.get().services = services().filter((x) => x.id !== id); db.save(); render(); return;
    }
    if (act === 'copy-link') {
      const v = $('#online-link').value;
      try { await navigator.clipboard.writeText(v); U.toast('تم نسخ الرابط', 'good'); } catch (err) { U.toast('انسخ الرابط يدويًا', 'warn'); }
      return;
    }
    if (act === 'toggle-online') { S().onlineEnabled = !S().onlineEnabled; db.save(); render(); return; }
    if (act === 'print-qr') {
      const link = location.origin + location.pathname.replace(/[^/]*$/, '') + 'book.html';
      let img = '';
      try { const q = qrcode(0, 'M'); q.addData(link); q.make(); img = q.createImgTag(10, 0); } catch (err) {}
      U.printSection('<div class="sheet" style="text-align:center"><h2>' + esc(S().business) + '</h2>' +
        '<p style="font-size:20px;margin:10px 0">امسح الكود واحجز موعدك</p>' + img +
        '<p style="margin-top:14px;color:#444">' + esc(S().phone) + '</p></div>', { title: 'QR الحجز' });
      return;
    }
    if (act === 'save-settings') {
      const st = S();
      st.business = $('#set-business').value.trim() || st.business;
      st.phone = $('#set-phone').value.trim();
      st.currency = $('#set-currency').value.trim() || 'ج.م';
      st.address = $('#set-address').value.trim();
      st.note = $('#set-note').value.trim();
      st.step = Number($('#set-step').value) || 15;
      st.buffer = Number($('#set-buffer').value) || 0;
      st.waTemplate = $('#set-wa').value;
      db.save(); U.toast('تم حفظ الإعدادات', 'good'); go('dashboard'); return;
    }
    if (act === 'add-range') {
      const d = Number(btn.dataset.day);
      const arr = S().hours[d] || (S().hours[d] = []);
      arr.push(['10:00', '14:00']); db.save(); render(); return;
    }
    if (act === 'del-range') {
      const d = Number(btn.dataset.day);
      const arr = S().hours[d] || [];
      arr.pop(); db.save(); render(); return;
    }
    if (act === 'save-hours') {
      const st = S();
      U.$$('.hours-row').forEach((row) => {
        const d = Number(row.dataset.day);
        const froms = U.$$('.h-from', row), tos = U.$$('.h-to', row);
        const ranges = [];
        froms.forEach((f, i) => { if (f.value && tos[i] && tos[i].value) ranges.push([f.value, tos[i].value]); });
        st.hours[d] = ranges;
      });
      db.save(); U.toast('تم حفظ ساعات العمل', 'good'); render(); return;
    }
    if (act === 'backup') { U.download('mawaeed-backup-' + U.todayISO() + '.json', db.exportJSON(), 'application/json'); return; }
    if (act === 'csv') {
      const rows = [['الكود', 'التاريخ', 'الوقت', 'العميل', 'الموبايل', 'الخدمة', 'السعر', 'الحالة']];
      bookings().forEach((b) => rows.push([b.code, b.date, b.time, b.customer, b.phone, serviceById(b.serviceId).name, serviceById(b.serviceId).price, STATUS[b.status].label]));
      U.csv(rows, 'mawaeed-bookings.csv'); return;
    }
    if (act === 'reset-demo') {
      if (!(await U.confirm('استبدال البيانات الحالية ببيانات العرض؟', { ok: 'استبدال' }))) return;
      localStorage.removeItem(db.key); db.importJSON(JSON.stringify({ data: seed() })); U.toast('تمت إعادة بيانات العرض', 'good'); go('dashboard'); return;
    }
    if (act === 'wipe') {
      if (!(await U.confirm('حذف كل البيانات والبدء فارغًا؟ لا يمكن التراجع.', { ok: 'حذف الكل' }))) return;
      const empty = seed();
      empty.bookings = [];
      db.importJSON(JSON.stringify({ data: empty })); U.toast('تم الحذف'); go('dashboard'); return;
    }
  });

  /* ---------------- تشغيل ---------------- */
  $('#btnNew').addEventListener('click', () => { form = freshForm(form.serviceId); go('new'); });
  $('#btnOnline').addEventListener('click', () => go('online'));
  $('#btnInstall') && $('#btnInstall').addEventListener('click', () => U.installApp());

  buildNav();
  form = freshForm(null);
  go('dashboard');
  U.registerSW('sw.js');
  if (CFG.piAppId && window.PiBridge) PiBridge.init(CFG).then(() => PiBridge.badge($('#piBadge')));
})();
