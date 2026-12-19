/* ==========================================================================
   دعوة — دعوات فرح إلكترونية بـQR وتشيك-إن على الباب (بدون سيرفر)
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const U = IB, { $, esc } = U;
  const KEY = 'wedding-invites-qr';

  function code6() {
    const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = ''; for (let i = 0; i < 6; i++) s += ch[Math.floor(Math.random() * ch.length)];
    return s;
  }
  function seed() {
    const d = U.addDays(U.todayISO(), 21);
    const g = (name, phone, seats, table, status, checked) => ({
      id: U.uid('g'), code: code6(), name, phone, seats, table, status: status || 'pending',
      checkedIn: !!checked, checkedAt: checked ? U.todayISO() : '', note: ''
    });
    return {
      settings: {
        bride: 'سلمى', groom: 'أحمد', date: d, time: '19:30',
        venue: 'قاعة النيل الكبرى — فندق سوفيتيل، القاهرة', mapUrl: 'https://maps.google.com/?q=30.0444,31.2357',
        message: 'بكل الحب والسعادة، نتشرف بدعوتكم لحضور حفل زفافنا ومشاركتنا فرحتنا.',
        contact: '01000000000', tables: 12, baseUrl: ''
      },
      guests: [
        g('عائلة المهندس سمير فؤاد', '01001234567', 4, 'A1', 'yes', true),
        g('أحمد سعيد', '01112223344', 1, 'B2', 'yes', false),
        g('منى إبراهيم', '01223334455', 2, 'B3', 'yes', false),
        g('محمود عبد الله', '01098765432', 2, 'C1', 'no', false),
        g('سارة حسن', '01234567890', 1, 'B4', 'pending', false),
        g('د. كريم فؤاد وعائلته', '01155667788', 3, 'A2', 'yes', false),
        g('هدى مصطفى', '01066554433', 2, 'C2', 'pending', false),
        g('طارق منير', '01199887766', 1, 'C3', 'no', false)
      ]
    };
  }

  const db = U.Store(KEY, seed());
  const S = () => db.get().settings;
  const guests = () => db.get().guests;
  const STATUS = { yes: { l: 'مؤكد', c: 'ok' }, no: { l: 'معتذر', c: 'no' }, pending: { l: 'بانتظار الرد', c: 'wait' } };

  function qr(text, cell) {
    try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag(cell || 3, 1); } catch (e) { return ''; }
  }
  function inviteUrl(g) {
    const base = (S().baseUrl || '').replace(/\/$/, '');
    const page = base ? base + '/invite.html' : location.origin + location.pathname.replace(/[^/]*$/, '') + 'invite.html';
    return page + '?g=' + encodeURIComponent(g.code);
  }

  const NAV = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: '◈', title: 'لوحة التحكم' },
    { id: 'guests', label: 'المعازيم', icon: '☰', title: 'قائمة المعازيم' },
    { id: 'checkin', label: 'تشيك-إن الباب', icon: '◎', title: 'تشيك-إن الباب' },
    { id: 'settings', label: 'الإعدادات', icon: '⚙', title: 'الإعدادات' }
  ];
  let view = 'dashboard';

  function buildNav() {
    $('#nav').innerHTML = NAV.map((n) => '<button class="nav-item" data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
    $('#bottomnav').innerHTML = NAV.map((n) => '<button data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
  }
  function go(v) {
    view = v;
    const item = NAV.find((n) => n.id === v) || NAV[0];
    $('#viewTitle').textContent = item.title;
    $('#viewSub').textContent = S().bride + ' و' + S().groom + ' · ' + U.fmtDate(S().date);
    U.$$('[data-go]').forEach((b) => b.classList.toggle('active', b.dataset.go === view));
    render(); window.scrollTo({ top: 0 });
  }
  function render() {
    const el = $('#view');
    if (view === 'dashboard') el.innerHTML = viewDash();
    else if (view === 'guests') el.innerHTML = viewGuests();
    else if (view === 'checkin') el.innerHTML = viewCheckin();
    else if (view === 'settings') el.innerHTML = viewSettings();
    afterRender();
  }

  function viewDash() {
    const st = S();
    const yes = guests().filter((g) => g.status === 'yes');
    const no = guests().filter((g) => g.status === 'no');
    const pend = guests().filter((g) => g.status === 'pending');
    const seats = U.sum(yes, 'seats');
    const checked = guests().filter((g) => g.checkedIn);
    const days = U.diffDays(U.todayISO(), st.date);
    return '<div class="grid g4 mb">' +
      '<div class="stat accent"><div class="k">مؤكدون</div><div class="v">' + yes.length + '</div><div class="d">' + seats + ' كرسي</div></div>' +
      '<div class="stat"><div class="k">بانتظار الرد</div><div class="v" style="color:var(--warn)">' + pend.length + '</div><div class="d">تحتاج متابعة</div></div>' +
      '<div class="stat"><div class="k">معتذرون</div><div class="v">' + no.length + '</div><div class="d">' + U.sum(no, 'seats') + ' كرسي متاح</div></div>' +
      '<div class="stat"><div class="k">حضروا الباب</div><div class="v">' + checked.length + '</div><div class="d">' + (days >= 0 ? 'باقي ' + days + ' يوم' : 'انتهى') + '</div></div>' +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>الدعوة</h3><button class="btn sm ghost" data-act="copy-invite">نسخ رابط دعوة</button></div>' +
        invCardHTML(null, true) + '</div>' +
      '<div class="card"><div class="card-h"><h3>متابعة الردود</h3><button class="btn sm primary" data-go="guests">القائمة</button></div>' +
        '<div class="stat-mini mb"><span class="pill ok">مؤكد ' + yes.length + '</span><span class="pill wait">بانتظار ' + pend.length + '</span><span class="pill no">معتذر ' + no.length + '</span></div>' +
        '<div class="list">' + (pend.length ? pend.slice(0, 5).map((g) => '<div class="list-item"><div class="avatar">' + esc(U.initials(g.name)) + '</div>' +
          '<div style="flex:1;min-width:0"><div class="bold">' + esc(g.name) + '</div><div class="small muted">' + g.seats + ' كرسي</div></div>' +
          '<a class="btn sm ok" target="_blank" rel="noopener" href="' + U.waLink(g.phone, 'أهلاً ' + g.name + '، بندعوكم لحضور فرح ' + S().bride + ' و' + S().groom + ' يوم ' + U.fmtDateLong(S().date) + '. التفاصيل والتأكيد: ' + inviteUrl(g)) + '">تذكير واتساب</a></div>').join('') :
          '<div class="empty">كل الردود وصلت</div>') + '</div>' +
        '<div class="divider"></div><div class="row between small"><span>الطاولات: <b>' + S().tables + '</b></span><span>الكراسي المؤكدة: <b>' + seats + '</b></span></div></div>' +
    '</div>';
  }

  function invCardHTML(g, preview) {
    const st = S();
    return '<div class="inv-card"><div class="inv-names">' + esc(st.bride) + ' و' + esc(st.groom) + '</div>' +
      '<div class="inv-sub">' + (g ? 'أهلاً ' + esc(g.name) : 'دعوة زفاف') + '</div>' +
      '<div class="inv-date">' + U.fmtDateLong(st.date) + '</div>' +
      '<div class="inv-sub">' + U.timeAr(st.time) + '</div>' +
      '<div class="inv-venue">' + esc(st.venue) + '</div>' +
      '<div class="inv-actions"><span class="badge acc">' + (g ? g.seats + ' كرسي' : 'دعوة رقمية') + '</span>' +
      (g && g.table ? '<span class="badge muted">طاولة ' + esc(g.table) + '</span>' : '') + '</div>' +
      (preview ? '<div class="small muted mt" style="max-width:420px;margin-inline:auto">' + esc(st.message) + '</div>' : '') +
      '</div>';
  }

  function viewGuests() {
    return '<div class="toolbar"><div class="search" style="max-width:300px"><input id="gq" type="search" placeholder="بحث بالاسم أو الموبايل"></div>' +
      '<select id="gf" style="max-width:160px"><option value="all">الكل</option><option value="yes">مؤكد</option><option value="pending">بانتظار</option><option value="no">معتذر</option></select>' +
      '<div class="spacer"></div><button class="btn sm ghost" data-act="export">CSV</button>' +
      '<button class="btn sm primary" data-act="add-guest">+ معزوم</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr><th>المعزوم</th><th>الموبايل</th><th>كراسي</th><th>طاولة</th><th>الرد</th><th>الباب</th><th></th></tr></thead><tbody id="gbody">' +
      guests().map((g) => '<tr data-n="' + esc(g.name.toLowerCase()) + '" data-s="' + g.status + '">' +
        '<td class="bold">' + esc(g.name) + '<div class="tiny muted num">' + esc(g.code) + '</div></td>' +
        '<td class="num small">' + esc(g.phone) + '</td><td>' + g.seats + '</td><td>' + esc(g.table || '-') + '</td>' +
        '<td><span class="pill ' + STATUS[g.status].c + '">' + STATUS[g.status].l + '</span></td>' +
        '<td>' + (g.checkedIn ? '<span class="badge good">حضر</span>' : '<span class="badge muted">لم يحضر</span>') + '</td>' +
        '<td><div class="t-actions"><button class="btn sm ghost" data-act="ticket" data-id="' + g.id + '">كارت</button>' +
        '<a class="btn sm ok" target="_blank" rel="noopener" href="' + U.waLink(g.phone, 'أهلاً ' + g.name + '، بندعوكم لفرح ' + S().bride + ' و' + S().groom + ' يوم ' + U.fmtDateLong(S().date) + '. التفاصيل: ' + inviteUrl(g)) + '">دعوة</a>' +
        '<button class="btn sm ghost" data-act="edit-guest" data-id="' + g.id + '">تعديل</button>' +
        '<button class="btn sm danger" data-act="del-guest" data-id="' + g.id + '">حذف</button></div></td></tr>').join('') +
      '</tbody></table></div></div>';
  }

  function guestForm(id) {
    const g = id ? guests().find((x) => x.id === id) : { name: '', phone: '', seats: 2, table: '', status: 'pending', note: '' };
    const m = U.modal('<div class="form-grid">' +
      '<div class="field full"><label>الاسم</label><input id="g-name" value="' + esc(g.name) + '"></div>' +
      '<div class="field"><label>الموبايل</label><input id="g-phone" value="' + esc(g.phone) + '"></div>' +
      '<div class="field"><label>عدد الكراسي</label><input id="g-seats" type="number" min="1" value="' + g.seats + '"></div>' +
      '<div class="field"><label>الطاولة</label><input id="g-table" value="' + esc(g.table) + '"></div>' +
      '<div class="field"><label>حالة الرد</label><select id="g-status">' + Object.keys(STATUS).map((k) => '<option value="' + k + '"' + (g.status === k ? ' selected' : '') + '>' + STATUS[k].l + '</option>').join('') + '</select></div>' +
      '</div>', { title: id ? 'تعديل معزوم' : 'معزوم جديد', footer: '<button class="btn primary" data-save>حفظ</button><button class="btn ghost" data-close>إلغاء</button>' });
    m.el.querySelector('[data-save]').addEventListener('click', () => {
      const name = m.el.querySelector('#g-name').value.trim();
      if (!name) { U.toast('اكتب الاسم', 'warn'); return; }
      const obj = {
        name, phone: m.el.querySelector('#g-phone').value.trim(),
        seats: Number(m.el.querySelector('#g-seats').value) || 1,
        table: m.el.querySelector('#g-table').value.trim(), status: m.el.querySelector('#g-status').value
      };
      const data = db.get();
      if (id) Object.assign(data.guests.find((x) => x.id === id), obj);
      else data.guests.push(Object.assign({ id: U.uid('g'), code: code6(), checkedIn: false, checkedAt: '', note: '' }, obj));
      db.save(); m.close(); render(); U.toast('تم الحفظ', 'good');
    });
  }

  function showTicket(g) {
    const html = '<div class="ticket"><div style="flex:1"><div class="bold" style="font-size:16px">' + esc(g.name) + '</div>' +
      '<div class="small muted">' + esc(S().bride) + ' و' + esc(S().groom) + ' · ' + U.fmtDate(S().date) + '</div>' +
      '<div class="row mt-s"><span class="badge acc">' + g.seats + ' كرسي</span>' + (g.table ? '<span class="badge muted">طاولة ' + esc(g.table) + '</span>' : '') + '</div>' +
      '<div class="tiny muted mt-s num">' + esc(g.code) + '</div></div><div class="qr">' + qr('WED:' + g.code, 3) + '</div></div>';
    const m = U.modal(html, { title: 'كارت دخول', footer: '<button class="btn primary" data-print>طباعة</button><button class="btn ghost" data-close>إغلاق</button>' });
    m.el.querySelector('[data-print]').addEventListener('click', () => {
      U.printSection('<div class="sheet" style="display:flex;justify-content:center;padding-top:20mm"><div style="width:120mm">' + html + '</div></div>', { title: 'كارت ' + g.name });
    });
  }

  function viewCheckin() {
    const checked = guests().filter((g) => g.checkedIn);
    const seatsIn = U.sum(checked, 'seats');
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>تشيك-إن</h3><span class="badge acc">' + checked.length + ' / ' + guests().length + '</span></div>' +
        '<div class="field"><label>كود الدعوة أو الاسم</label><div class="row nowrap">' +
          '<input id="ci" placeholder="ABC123 أو اسم المعزوم" style="flex:1"><button class="btn primary" data-act="ci-go">تسجيل</button></div></div>' +
        '<div class="row mt"><button class="btn ghost" data-act="scan">📷 مسح QR</button></div>' +
        '<div id="scan-holder" class="mt"></div>' +
        '<div class="divider"></div>' +
        '<div class="grid g2"><div class="stat"><div class="k">حضروا</div><div class="v">' + checked.length + '</div></div>' +
        '<div class="stat"><div class="k">كراسي دخلت</div><div class="v">' + seatsIn + '</div></div></div></div>' +
      '<div class="card"><div class="card-h"><h3>آخر الحضور</h3></div>' +
        '<div class="list">' + (checked.length ? checked.slice(-6).reverse().map((g) => '<div class="list-item"><div class="avatar">' + esc(U.initials(g.name)) + '</div>' +
          '<div style="flex:1"><div class="bold">' + esc(g.name) + '</div><div class="small muted">' + g.seats + ' كرسي · طاولة ' + esc(g.table || '-') + '</div></div>' +
          '<span class="badge good">دخل</span></div>').join('') : '<div class="empty">لا حضور بعد</div>') + '</div></div></div>';
  }
  function doCheckin(q) {
    const s = String(q || '').trim().toLowerCase().replace(/^wed:/, '');
    const g = guests().find((x) => x.code.toLowerCase() === s) || guests().find((x) => x.name.toLowerCase().includes(s));
    if (!g) { U.toast('غير موجود في القائمة', 'bad'); return; }
    if (g.checkedIn) { U.toast(g.name + ' مسجل حضوره بالفعل', 'warn'); return; }
    g.checkedIn = true; g.checkedAt = U.todayISO(); if (g.status === 'pending') g.status = 'yes';
    db.save(); render(); U.toast('أهلاً ' + g.name + ' (' + g.seats + ' كرسي)', 'good');
  }

  function viewSettings() {
    const st = S();
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>بيانات الفرح</h3></div><div class="col">' +
        '<div class="form-grid"><div class="field"><label>العروسة</label><input id="s-bride" value="' + esc(st.bride) + '"></div>' +
        '<div class="field"><label>العريس</label><input id="s-groom" value="' + esc(st.groom) + '"></div></div>' +
        '<div class="form-grid"><div class="field"><label>التاريخ</label><input type="date" id="s-date" value="' + st.date + '"></div>' +
        '<div class="field"><label>الوقت</label><input type="time" id="s-time" value="' + st.time + '"></div></div>' +
        '<div class="field"><label>المكان</label><input id="s-venue" value="' + esc(st.venue) + '"></div>' +
        '<div class="field"><label>رابط الخريطة</label><input id="s-map" value="' + esc(st.mapUrl) + '"></div>' +
        '<div class="field"><label>رسالة الدعوة</label><textarea id="s-msg">' + esc(st.message) + '</textarea></div>' +
        '<div class="form-grid"><div class="field"><label>هاتف التواصل</label><input id="s-contact" value="' + esc(st.contact) + '"></div>' +
        '<div class="field"><label>عدد الطاولات</label><input id="s-tables" type="number" min="1" value="' + st.tables + '"></div></div>' +
        '<div class="field"><label>رابط موقعك (اختياري)</label><input id="s-base" value="' + esc(st.baseUrl) + '" placeholder="https://example.com/wedding"></div>' +
        '<button class="btn primary" data-act="save-settings">حفظ</button></div></div>' +
      '<div class="card"><div class="card-h"><h3>البيانات</h3></div>' +
        '<div class="row"><button class="btn ghost" data-act="backup">نسخة احتياطية</button>' +
        '<label class="btn ghost" style="cursor:pointer">استعادة<input type="file" id="restore" accept="application/json" hidden></label></div>' +
        '<div class="divider"></div><button class="btn danger" data-act="reset">إعادة بيانات العرض</button>' +
        '<div class="small muted mt-s">صفحة الدعوة invite.html تعمل بدون سيرفر وتقرأ نفس البيانات على هذا الجهاز. لنشرها للضيوف ارفعها على موقعك (الرابط في الإعدادات).</div></div></div>';
  }

  /* ---------------- ماسح ---------------- */
  let scanning = false;
  async function startScan() {
    const holder = $('#scan-holder');
    if (!holder) return;
    holder.innerHTML = '<div style="border-radius:14px;overflow:hidden;background:#000;aspect-ratio:4/3"><video id="scan-video" playsinline muted style="width:100%;height:100%;object-fit:cover"></video></div>';
    const video = $('#scan-video');
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
    catch (e) { holder.innerHTML = '<div class="empty">تعذر فتح الكاميرا</div>'; return; }
    video.srcObject = stream; await video.play(); scanning = true;
    const stop = () => { scanning = false; stream.getTracks().forEach((t) => t.stop()); };
    if ('BarcodeDetector' in window) {
      const det = new window.BarcodeDetector({ formats: ['qr_code'] });
      const loop = async () => { if (!scanning) return; try { const c = await det.detect(video); if (c && c.length) { stop(); doCheckin(c[0].rawValue); return; } } catch (e) {} setTimeout(loop, 350); };
      loop();
    } else if (window.ZXing && window.ZXing.BrowserQRCodeReader) {
      const reader = new window.ZXing.BrowserQRCodeReader();
      reader.decodeFromVideoDevice(null, video, (res) => { if (res && scanning) { stop(); reader.reset(); doCheckin(res.getText()); } }).catch(() => {});
    } else { holder.innerHTML = '<div class="empty">المتصفح لا يدعم قراءة QR</div>'; stop(); }
  }

  function afterRender() {
    if (view === 'guests') {
      const q = $('#gq'), f = $('#gf');
      const filt = () => {
        const s = (q.value || '').trim().toLowerCase(), st = f.value;
        U.$$('#gbody tr').forEach((tr) => {
          const ok = (!s || tr.dataset.n.includes(s)) && (st === 'all' || tr.dataset.s === st);
          tr.style.display = ok ? '' : 'none';
        });
      };
      if (q) q.addEventListener('input', filt);
      if (f) f.addEventListener('change', filt);
    }
    if (view === 'checkin') {
      const ci = $('#ci');
      if (ci) ci.addEventListener('keydown', (e) => { if (e.key === 'Enter') doCheckin(ci.value); });
    }
    if (view === 'settings') {
      const r = $('#restore');
      if (r) r.addEventListener('change', () => {
        const f = r.files[0]; if (!f) return;
        const fr = new FileReader();
        fr.onload = () => { try { db.importJSON(String(fr.result)); U.toast('تم الاستعادة', 'good'); go('dashboard'); } catch (e) { U.toast('ملف غير صالح', 'bad'); } };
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
    if (act === 'add-guest') { guestForm(null); return; }
    if (act === 'edit-guest') { guestForm(id); return; }
    if (act === 'ticket') { showTicket(guests().find((g) => g.id === id)); return; }
    if (act === 'del-guest') {
      if (!(await U.confirm('حذف المعزوم؟', { ok: 'حذف' }))) return;
      db.get().guests = guests().filter((g) => g.id !== id); db.save(); render(); return;
    }
    if (act === 'ci-go') { doCheckin(($('#ci') || {}).value); return; }
    if (act === 'scan') { startScan(); return; }
    if (act === 'copy-invite') {
      const g = guests()[0];
      try { await navigator.clipboard.writeText(g ? inviteUrl(g) : location.href); U.toast('تم نسخ رابط دعوة', 'good'); } catch (err) { U.toast('انسخ الرابط يدويًا', 'warn'); }
      return;
    }
    if (act === 'export') {
      const rows = [['الاسم', 'الموبايل', 'الكود', 'كراسي', 'طاولة', 'الرد', 'حضر', 'رابط الدعوة']];
      guests().forEach((g) => rows.push([g.name, g.phone, g.code, g.seats, g.table, STATUS[g.status].l, g.checkedIn ? 'نعم' : 'لا', inviteUrl(g)]));
      U.csv(rows, 'guests.csv'); return;
    }
    if (act === 'backup') { U.download('wedding-backup-' + U.todayISO() + '.json', db.exportJSON(), 'application/json'); return; }
    if (act === 'save-settings') {
      const st = S();
      st.bride = $('#s-bride').value.trim() || st.bride; st.groom = $('#s-groom').value.trim() || st.groom;
      st.date = $('#s-date').value; st.time = $('#s-time').value;
      st.venue = $('#s-venue').value.trim(); st.mapUrl = $('#s-map').value.trim();
      st.message = $('#s-msg').value; st.contact = $('#s-contact').value.trim();
      st.tables = Number($('#s-tables').value) || st.tables; st.baseUrl = $('#s-base').value.trim();
      db.save(); U.toast('تم الحفظ', 'good'); go('dashboard'); return;
    }
    if (act === 'reset') {
      if (!(await U.confirm('استبدال البيانات ببيانات العرض؟', { ok: 'استبدال' }))) return;
      db.importJSON(JSON.stringify({ data: seed() })); U.toast('تمت إعادة بيانات العرض', 'good'); go('dashboard'); return;
    }
  });

  buildNav();
  go('dashboard');
  U.registerSW('sw.js');
  if (CFG.piAppId && window.PiBridge) PiBridge.init(CFG).then(() => PiBridge.badge($('#piBadge')));
})();
