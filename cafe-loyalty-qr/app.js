/* ==========================================================================
   نقاط — نظام نقاط ولاء بالـQR للكافيهات والمطاعم (بدون سيرفر)
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const U = IB, { $, esc } = U;
  const KEY = 'cafe-loyalty-qr';

  function code6() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }
  function seed() {
    const today = U.todayISO();
    const mk = (name, phone, points, earned, redeemed, days) => ({
      id: U.uid('cus'), code: code6(), name, phone, points, totalEarned: earned, totalRedeemed: redeemed,
      createdAt: U.addDays(today, -days), lastVisit: U.addDays(today, -Math.max(0, days - 5))
    });
    const customers = [
      mk('أحمد سعيد', '01001234567', 120, 220, 100, 40),
      mk('منى إبراهيم', '01112223344', 45, 45, 0, 22),
      mk('محمود عبد الله', '01223334455', 260, 460, 200, 65),
      mk('سارة حسن', '01098765432', 15, 15, 0, 8),
      mk('كريم فؤاد', '01234567890', 75, 75, 0, 12),
      mk('هدى مصطفى', '01155667788', 8, 8, 0, 3)
    ];
    const rewards = [
      { id: 'rw-1', name: 'قهوة مجانية', cost: 50, active: true },
      { id: 'rw-2', name: 'حلوى مجانية', cost: 80, active: true },
      { id: 'rw-3', name: 'خصم 25%', cost: 120, active: true },
      { id: 'rw-4', name: 'وجبة كاملة', cost: 300, active: true }
    ];
    const txs = [];
    customers.forEach((c, i) => {
      txs.push({ id: U.uid('tx'), customerId: c.id, type: 'earn', points: c.totalEarned, note: 'رصيد افتتاحي', date: U.addDays(today, -(20 - i)) });
      if (c.totalRedeemed) txs.push({ id: U.uid('tx'), customerId: c.id, type: 'redeem', points: -c.totalRedeemed, note: 'استبدال مكافأة', date: U.addDays(today, -(5 + i)) });
    });
    return {
      settings: {
        name: 'كافيه سِدر', phone: '01000000000', currency: CFG.currency || 'ج.م',
        pointsPerEGP: 1, welcome: 10, waTemplate: 'أهلاً {name}، رصيدك في {shop} بقى {points} نقطة. تقدر تستبدلها بأي مكافأة عند الكاشير.',
        note: 'نقطة لكل جنيه'
      },
      customers, rewards, txs
    };
  }

  const db = U.Store(KEY, seed());
  const S = () => db.get().settings;
  const customers = () => db.get().customers;
  const rewards = () => db.get().rewards;
  const txs = () => db.get().txs;
  const cur = () => S().currency || 'ج.م';
  const findCustomer = (q) => {
    const s = String(q || '').trim().toLowerCase();
    if (!s) return null;
    return customers().find((c) => c.code.toLowerCase() === s || U.digits(c.phone) === U.digits(s) || c.name.toLowerCase().includes(s)) || null;
  };

  function qr(text, cell) {
    try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag(cell || 3, 2); }
    catch (e) { return ''; }
  }

  /* ---------------- تنقل ---------------- */
  const NAV = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: '◈', title: 'لوحة التحكم' },
    { id: 'cashier', label: 'الكاشير', icon: '◎', title: 'الكاشير — إضافة واستبدال نقاط' },
    { id: 'customers', label: 'العملاء', icon: '☺', title: 'العملاء' },
    { id: 'rewards', label: 'المكافآت', icon: '★', title: 'المكافآت' },
    { id: 'settings', label: 'الإعدادات', icon: '⚙', title: 'الإعدادات' }
  ];
  let view = 'dashboard';
  let activeId = null;

  function buildNav() {
    $('#nav').innerHTML = NAV.map((n) => '<button class="nav-item" data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
    $('#bottomnav').innerHTML = NAV.map((n) => '<button data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
  }
  function go(v) {
    view = v;
    const item = NAV.find((n) => n.id === v) || NAV[0];
    $('#viewTitle').textContent = item.title;
    $('#viewSub').textContent = S().name + ' · ' + U.fmtDateLong(U.todayISO());
    U.$$('[data-go]').forEach((b) => b.classList.toggle('active', b.dataset.go === view));
    render(); window.scrollTo({ top: 0 });
  }
  function render() {
    const el = $('#view');
    if (view === 'dashboard') el.innerHTML = viewDash();
    else if (view === 'cashier') el.innerHTML = viewCashier();
    else if (view === 'customers') el.innerHTML = viewCustomers();
    else if (view === 'rewards') el.innerHTML = viewRewards();
    else if (view === 'settings') el.innerHTML = viewSettings();
    afterRender();
  }

  /* ---------------- لوحة التحكم ---------------- */
  function viewDash() {
    const today = U.todayISO();
    const totalPoints = U.sum(customers(), 'points');
    const todayTx = txs().filter((t) => t.date === today);
    const top = U.sortBy(customers(), 'totalEarned', 'desc').slice(0, 5);
    return '<div class="grid g4 mb">' +
      '<div class="stat accent"><div class="k">عدد العملاء</div><div class="v">' + customers().length + '</div><div class="d">في برنامج الولاء</div></div>' +
      '<div class="stat"><div class="k">نقاط متاحة عند العملاء</div><div class="v">' + totalPoints.toLocaleString('en-US') + '</div><div class="d">التزام عليك عند الاستبدال</div></div>' +
      '<div class="stat"><div class="k">حركات اليوم</div><div class="v">' + todayTx.length + '</div><div class="d">' + todayTx.filter((t) => t.type === 'earn').length + ' إضافة / ' + todayTx.filter((t) => t.type === 'redeem').length + ' استبدال</div></div>' +
      '<div class="stat"><div class="k">إجمالي النقاط الممنوحة</div><div class="v">' + U.sum(customers(), 'totalEarned').toLocaleString('en-US') + '</div><div class="d">منذ البداية</div></div>' +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>أفضل العملاء</h3><button class="btn sm primary" data-act="go-cashier">فتح الكاشير</button></div>' +
        '<div class="list">' + (top.length ? top.map((c) => '<div class="list-item"><div class="avatar">' + esc(U.initials(c.name)) + '</div>' +
          '<div style="flex:1;min-width:0"><div class="bold">' + esc(c.name) + '</div><div class="small muted num">' + esc(c.phone) + '</div></div>' +
          '<div class="bold" style="color:var(--acc)">' + c.points + ' نقطة</div></div>').join('') : '<div class="empty">لا عملاء بعد</div>') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>آخر الحركات</h3></div>' +
        '<div>' + (txs().length ? U.sortBy(txs(), 'date', 'desc').slice(0, 7).map((t) => {
          const c = customers().find((x) => x.id === t.customerId) || { name: 'محذوف' };
          return '<div class="tx"><span class="badge ' + (t.type === 'earn' ? 'good' : 'warn') + '">' + (t.type === 'earn' ? 'إضافة' : 'استبدال') + '</span>' +
            '<span>' + esc(c.name) + '</span><span class="small muted">' + U.fmtDate(t.date) + '</span>' +
            '<span class="pts ' + (t.points > 0 ? 'plus' : 'minus') + '">' + (t.points > 0 ? '+' : '') + t.points + '</span></div>';
        }).join('') : '<div class="empty">لا حركات</div>') + '</div></div>' +
    '</div>';
  }

  /* ---------------- الكاشير ---------------- */
  function viewCashier() {
    const c = activeId ? customers().find((x) => x.id === activeId) : null;
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>ابحث عن العميل</h3></div>' +
        '<div class="field"><label>رقم الموبايل أو كود الكارت أو الاسم</label>' +
          '<div class="row nowrap"><input id="q" type="search" placeholder="01xxxxxxxxx / ABC123" style="flex:1">' +
          '<button class="btn primary" data-act="find">بحث</button></div></div>' +
        '<div class="row mt"><button class="btn ghost" data-act="scan">📷 مسح QR بالكاميرا</button>' +
        '<button class="btn ghost" data-act="add-cust">+ عميل جديد</button></div>' +
        '<div id="scan-holder" class="mt"></div>' +
        '<div class="divider"></div>' +
        '<div class="small muted">الكارت المطبوع فيه QR بكود العميل. الكاشير يمسحه أو يكتب رقم الموبايل.</div>' +
      '</div>' +
      '<div>' + (c ? customerPanel(c) : '<div class="card"><div class="card-h"><h3>اختيار سريع</h3><span class="small muted">آخر العملاء</span></div><div class="list">' +
        (customers().length ? U.sortBy(customers(), 'lastVisit', 'desc').slice(0, 6).map((x) =>
          '<div class="list-item" data-act="open-cust" data-id="' + x.id + '" style="cursor:pointer"><div class="avatar">' + esc(U.initials(x.name)) + '</div>' +
          '<div style="flex:1;min-width:0"><div class="bold">' + esc(x.name) + '</div><div class="small muted num">' + esc(x.phone) + '</div></div>' +
          '<div class="bold" style="color:var(--acc)">' + x.points + ' نقطة</div></div>').join('') : '<div class="empty">لا عملاء — أضف أول عميل</div>') +
        '</div></div>') + '</div>' +
    '</div>';
  }

  function customerPanel(c) {
    const canRedeem = rewards().filter((r) => r.active !== false);
    return '<div class="cust-card mb"><div class="row between" style="align-items:flex-start">' +
      '<div><div class="bold" style="font-size:18px">' + esc(c.name) + '</div>' +
      '<div class="small muted num">' + esc(c.phone) + ' · كود ' + esc(c.code) + '</div></div>' +
      '<div class="badge acc">عضو ولاء</div></div>' +
      '<div class="row mt" style="align-items:flex-end;gap:20px">' +
        '<div><div class="points-big">' + c.points + '</div><div class="points-lbl">نقطة متاحة</div></div>' +
        '<div><div class="bold">' + c.totalEarned + '</div><div class="points-lbl">إجمالي مكتسب</div></div>' +
        '<div><div class="bold">' + c.totalRedeemed + '</div><div class="points-lbl">مستبدل</div></div>' +
      '</div></div>' +
      '<div class="card mb"><div class="card-h"><h3>إضافة نقاط</h3></div>' +
        '<div class="form-grid">' +
          '<div class="field"><label>قيمة الفاتورة (' + cur() + ')</label><input id="bill" type="number" min="0" step="1" placeholder="0"></div>' +
          '<div class="field"><label>أو نقاط يدوية</label><input id="manual" type="number" min="0" step="1" placeholder="0"></div>' +
        '</div>' +
        '<div class="row mt"><button class="btn primary" data-act="earn">إضافة النقاط</button>' +
        '<button class="btn ghost" data-act="earn-welcome">+ ' + (S().welcome || 0) + ' ترحيب</button></div>' +
        '<div class="small muted mt-s">النظام: ' + (S().pointsPerEGP || 1) + ' نقطة لكل ' + cur() + ' — أو أدخل نقاطًا يدوية.</div></div>' +
      '<div class="card mb"><div class="card-h"><h3>استبدال مكافأة</h3></div><div class="redeem-grid">' +
        canRedeem.map((r) => '<div class="redeem ' + (c.points < r.cost ? 'disabled' : '') + '">' +
          '<div class="bold">' + esc(r.name) + '</div><div class="cost">' + r.cost + ' نقطة</div>' +
          '<button class="btn sm ' + (c.points >= r.cost ? 'primary' : 'ghost') + ' mt-s" data-act="redeem" data-id="' + r.id + '"' + (c.points >= r.cost ? '' : ' disabled') + '>استبدال</button></div>').join('') +
      '</div></div>' +
      '<div class="card"><div class="card-h"><h3>حركات العميل</h3>' +
        '<div class="row"><a class="btn sm ok" target="_blank" rel="noopener" href="' + U.waLink(c.phone, (S().waTemplate || '').replace('{name}', c.name).replace('{shop}', S().name).replace('{points}', c.points)) + '">واتساب</a>' +
        '<button class="btn sm ghost" data-act="print-card" data-id="' + c.id + '">طباعة الكارت</button></div></div>' +
        '<div>' + (txs().filter((t) => t.customerId === c.id).length ? U.sortBy(txs().filter((t) => t.customerId === c.id), 'date', 'desc').slice(0, 8).map((t) =>
          '<div class="tx"><span class="badge ' + (t.type === 'earn' ? 'good' : 'warn') + '">' + (t.type === 'earn' ? 'إضافة' : 'استبدال') + '</span>' +
          '<span>' + esc(t.note || '') + '</span><span class="small muted">' + U.fmtDate(t.date) + '</span>' +
          '<span class="pts ' + (t.points > 0 ? 'plus' : 'minus') + '">' + (t.points > 0 ? '+' : '') + t.points + '</span></div>').join('') :
          '<div class="empty">لا حركات</div>') + '</div></div>';
  }

  function addTx(c, type, points, note) {
    const data = db.get();
    const p = Math.round(points);
    if (type === 'earn') { c.points += p; c.totalEarned += p; } else { c.points -= p; c.totalRedeemed += p; }
    c.lastVisit = U.todayISO();
    data.txs.push({ id: U.uid('tx'), customerId: c.id, type, points: type === 'earn' ? p : -p, note, date: U.todayISO() });
    db.save();
  }

  /* ---------------- العملاء ---------------- */
  function viewCustomers() {
    return '<div class="toolbar"><div class="search" style="max-width:320px"><input id="cq" type="search" placeholder="بحث بالاسم أو الموبايل"></div>' +
      '<div class="spacer"></div><button class="btn sm ghost" data-act="export">CSV</button>' +
      '<button class="btn sm primary" data-act="add-cust">+ عميل</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr><th>العميل</th><th>الكود</th><th>الموبايل</th><th>النقاط</th><th>إجمالي مكتسب</th><th>آخر زيارة</th><th></th></tr></thead><tbody id="cust-body">' +
      customers().map(custRow).join('') + '</tbody></table></div></div>';
  }
  function custRow(c) {
    return '<tr data-name="' + esc(c.name.toLowerCase()) + '" data-phone="' + esc(c.phone) + '">' +
      '<td class="bold">' + esc(c.name) + '</td><td class="num">' + esc(c.code) + '</td>' +
      '<td class="num">' + esc(c.phone) + '</td><td class="bold" style="color:var(--acc)">' + c.points + '</td>' +
      '<td>' + c.totalEarned + '</td><td class="small">' + (c.lastVisit ? U.fmtDate(c.lastVisit) : '-') + '</td>' +
      '<td><div class="t-actions"><button class="btn sm ghost" data-act="open-cust" data-id="' + c.id + '">فتح</button>' +
      '<button class="btn sm ghost" data-act="print-card" data-id="' + c.id + '">كارت</button>' +
      '<button class="btn sm danger" data-act="del-cust" data-id="' + c.id + '">حذف</button></div></td></tr>';
  }

  function customerForm(id) {
    const c = id ? customers().find((x) => x.id === id) : { name: '', phone: '', points: 0 };
    const m = U.modal('<div class="form-grid">' +
      '<div class="field full"><label>الاسم</label><input id="c-name" value="' + esc(c.name) + '"></div>' +
      '<div class="field"><label>الموبايل</label><input id="c-phone" value="' + esc(c.phone) + '"></div>' +
      '<div class="field"><label>نقاط البداية</label><input id="c-points" type="number" min="0" value="' + (id ? c.points : S().welcome || 0) + '"></div></div>',
      { title: id ? 'تعديل عميل' : 'عميل جديد', footer: '<button class="btn primary" data-save>حفظ</button><button class="btn ghost" data-close>إلغاء</button>' });
    m.el.querySelector('[data-save]').addEventListener('click', () => {
      const name = m.el.querySelector('#c-name').value.trim();
      const phone = m.el.querySelector('#c-phone').value.trim();
      if (!name) { U.toast('اكتب الاسم', 'warn'); return; }
      if (customers().some((x) => U.digits(x.phone) === U.digits(phone) && x.id !== id && phone)) { U.toast('الرقم مسجل لعميل آخر', 'bad'); return; }
      const data = db.get();
      if (id) {
        Object.assign(data.customers.find((x) => x.id === id), { name, phone });
      } else {
        const pts = Number(m.el.querySelector('#c-points').value) || 0;
        const nc = { id: U.uid('cus'), code: code6(), name, phone, points: pts, totalEarned: pts, totalRedeemed: 0, createdAt: U.todayISO(), lastVisit: U.todayISO() };
        data.customers.push(nc);
        if (pts) data.txs.push({ id: U.uid('tx'), customerId: nc.id, type: 'earn', points: pts, note: 'نقاط ترحيب', date: U.todayISO() });
        activeId = nc.id;
      }
      db.save(); m.close(); render(); U.toast('تم الحفظ', 'good');
    });
  }

  /* ---------------- المكافآت ---------------- */
  function viewRewards() {
    return '<div class="toolbar"><div class="spacer"></div><button class="btn primary" data-act="add-reward">+ مكافأة</button></div>' +
      '<div class="grid auto">' + rewards().map((r) => '<div class="card"><div class="card-h"><h3>' + esc(r.name) + '</h3>' +
        (r.active !== false ? '<span class="badge good">مفعّلة</span>' : '<span class="badge muted">موقوفة</span>') + '</div>' +
        '<div class="kv"><span class="k">التكلفة</span><span class="v">' + r.cost + ' نقطة</span></div>' +
        '<div class="kv"><span class="k">استُبدلت</span><span class="v">' + txs().filter((t) => t.type === 'redeem' && t.note === r.name).length + ' مرة</span></div>' +
        '<div class="row mt"><button class="btn sm ghost" data-act="edit-reward" data-id="' + r.id + '">تعديل</button>' +
        '<button class="btn sm ghost" data-act="toggle-reward" data-id="' + r.id + '">' + (r.active !== false ? 'إيقاف' : 'تفعيل') + '</button>' +
        '<button class="btn sm danger" data-act="del-reward" data-id="' + r.id + '">حذف</button></div></div>').join('') + '</div>';
  }
  function rewardForm(id) {
    const r = id ? rewards().find((x) => x.id === id) : { name: '', cost: 50 };
    const m = U.modal('<div class="form-grid"><div class="field full"><label>اسم المكافأة</label><input id="r-name" value="' + esc(r.name) + '" placeholder="قهوة مجانية"></div>' +
      '<div class="field"><label>التكلفة بالنقاط</label><input id="r-cost" type="number" min="1" value="' + r.cost + '"></div></div>',
      { title: id ? 'تعديل مكافأة' : 'مكافأة جديدة', footer: '<button class="btn primary" data-save>حفظ</button><button class="btn ghost" data-close>إلغاء</button>' });
    m.el.querySelector('[data-save]').addEventListener('click', () => {
      const name = m.el.querySelector('#r-name').value.trim();
      const cost = Number(m.el.querySelector('#r-cost').value) || 0;
      if (!name || cost <= 0) { U.toast('أكمل البيانات', 'warn'); return; }
      const data = db.get();
      if (id) Object.assign(data.rewards.find((x) => x.id === id), { name, cost });
      else data.rewards.push({ id: U.uid('rw'), name, cost, active: true });
      db.save(); m.close(); render(); U.toast('تم الحفظ', 'good');
    });
  }

  /* ---------------- الإعدادات ---------------- */
  function viewSettings() {
    const st = S();
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>بيانات المكان</h3></div><div class="col">' +
        '<div class="field"><label>الاسم</label><input id="s-name" value="' + esc(st.name) + '"></div>' +
        '<div class="form-grid"><div class="field"><label>الهاتف</label><input id="s-phone" value="' + esc(st.phone) + '"></div>' +
        '<div class="field"><label>العملة</label><input id="s-currency" value="' + esc(st.currency) + '"></div></div>' +
        '<div class="form-grid"><div class="field"><label>نقطة لكل وحدة عملة</label><input id="s-rate" type="number" min="0" step="0.5" value="' + st.pointsPerEGP + '"></div>' +
        '<div class="field"><label>نقاط الترحيب</label><input id="s-welcome" type="number" min="0" value="' + st.welcome + '"></div></div>' +
        '<div class="field"><label>رسالة واتساب</label><textarea id="s-wa">' + esc(st.waTemplate) + '</textarea>' +
        '<span class="hint">{name} {shop} {points}</span></div>' +
        '<button class="btn primary" data-act="save-settings">حفظ</button></div></div>' +
      '<div class="col"><div class="card"><div class="card-h"><h3>البيانات</h3></div>' +
        '<div class="row"><button class="btn ghost" data-act="backup">نسخة احتياطية</button>' +
        '<label class="btn ghost" style="cursor:pointer">استعادة<input type="file" id="restore" accept="application/json" hidden></label></div>' +
        '<div class="divider"></div><button class="btn danger" data-act="reset">إعادة بيانات العرض</button>' +
        '<div class="small muted mt-s">البيانات محفوظة في هذا المتصفح. اعمل نسخة احتياطية دوريًا.</div></div>' +
        '<div class="card"><div class="card-h"><h3>نموذج الكارت</h3></div><div id="card-prev" class="center">' +
          (customers()[0] ? '<div class="loyalty-card" style="margin:0 auto"><div class="lc-name">' + esc(customers()[0].name) + '</div>' +
          '<div class="lc-sub">' + esc(st.name) + '</div><div class="lc-pts">' + customers()[0].points + ' نقطة</div>' +
          '<div class="qr-box">' + qr('LOYAL:' + customers()[0].code, 2) + '</div></div>' : '') +
        '</div><div class="small muted mt-s center">هذا شكل الكارت اللي يُطبع للعميل.</div></div></div></div>';
  }

  /* ---------------- طباعة الكارت ---------------- */
  function printCard(id) {
    const c = customers().find((x) => x.id === id);
    if (!c) return;
    const st = S();
    const html = '<div style="width:85mm;height:54mm;border-radius:4mm;padding:5mm;color:#0b1120;background:linear-gradient(135deg,#f7d488,#ffb26b);position:relative;font-family:Tahoma,sans-serif">' +
      '<div style="font-weight:800;font-size:13pt">' + esc(st.name) + '</div>' +
      '<div style="font-size:8pt;opacity:.75">كارت عميل مميز</div>' +
      '<div style="font-weight:800;font-size:12pt;margin-top:4mm">' + esc(c.name) + '</div>' +
      '<div style="font-size:8pt">' + esc(c.phone) + '</div>' +
      '<div style="position:absolute;bottom:5mm;right:5mm;font-weight:800;font-size:14pt">' + c.points + ' نقطة</div>' +
      '<div style="position:absolute;bottom:4mm;left:4mm;background:#fff;padding:1.5mm;border-radius:2mm">' + qr('LOYAL:' + c.code, 3) + '</div>' +
      '</div>';
    U.printSection('<div class="sheet" style="display:flex;justify-content:center;align-items:flex-start;padding-top:20mm">' + html + '</div>', { title: 'كارت ' + c.name });
  }

  /* ---------------- ماسح QR ---------------- */
  let scanning = false;
  async function startScan() {
    const holder = $('#scan-holder');
    if (!holder) return;
    holder.innerHTML = '<div class="scan-frame"><video id="scan-video" playsinline muted></video>' +
      '<span class="corner c1"></span><span class="corner c2"></span><span class="corner c3"></span><span class="corner c4"></span></div>' +
      '<div class="small muted mt-s">وجّه الكاميرا ناحية كود العميل…</div>';
    const video = $('#scan-video');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    } catch (e) { holder.innerHTML = '<div class="empty">تعذر فتح الكاميرا. اكتب كود العميل يدويًا.</div>'; return; }
    video.srcObject = stream; await video.play();
    scanning = true;

    const stop = () => { scanning = false; stream.getTracks().forEach((t) => t.stop()); };

    if ('BarcodeDetector' in window) {
      const det = new window.BarcodeDetector({ formats: ['qr_code'] });
      const loop = async () => {
        if (!scanning) return;
        try {
          const codes = await det.detect(video);
          if (codes && codes.length) { handleScan(codes[0].rawValue); stop(); return; }
        } catch (e) {}
        setTimeout(loop, 350);
      };
      loop();
    } else if (window.ZXing && window.ZXing.BrowserQRCodeReader) {
      const reader = new window.ZXing.BrowserQRCodeReader();
      reader.decodeFromVideoDevice(null, video, (res) => {
        if (res && res.getText && scanning) { handleScan(res.getText()); stop(); reader.reset(); }
      }).catch(() => {});
    } else {
      holder.innerHTML = '<div class="empty">المتصفح لا يدعم قراءة QR. اكتب الكود يدويًا.</div>';
      stop();
    }
  }
  function handleScan(raw) {
    const code = String(raw || '').replace(/^LOYAL:/, '').trim();
    const c = customers().find((x) => x.code.toLowerCase() === code.toLowerCase());
    if (c) { activeId = c.id; U.toast('تم العثور على ' + c.name, 'good'); render(); }
    else U.toast('كود غير معروف: ' + code, 'bad');
  }

  /* ---------------- أحداث ---------------- */
  function afterRender() {
    if (view === 'customers') {
      const q = $('#cq');
      if (q) q.addEventListener('input', () => {
        const s = q.value.trim().toLowerCase();
        U.$$('#cust-body tr').forEach((tr) => {
          const hit = !s || tr.dataset.name.includes(s) || tr.dataset.phone.includes(s);
          tr.style.display = hit ? '' : 'none';
        });
      });
    }
    if (view === 'cashier') {
      const q = $('#q');
      if (q) q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { doFind(); } });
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
  function doFind() {
    const q = $('#q');
    const c = findCustomer(q ? q.value : '');
    if (!c) { U.toast('العميل غير موجود. أضفه أولاً.', 'warn'); return; }
    activeId = c.id; render();
  }

  document.addEventListener('click', async (e) => {
    const goBtn = e.target.closest('[data-go]');
    if (goBtn) { go(goBtn.dataset.go); return; }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act, id = btn.dataset.id;
    const c = activeId ? customers().find((x) => x.id === activeId) : null;
    if (act === 'go-cashier') { go('cashier'); return; }
    if (act === 'find') { doFind(); return; }
    if (act === 'scan') { startScan(); return; }
    if (act === 'add-cust') { customerForm(null); return; }
    if (act === 'open-cust') { activeId = id; go('cashier'); return; }
    if (act === 'earn') {
      if (!c) return;
      const bill = Number(($('#bill') || {}).value) || 0;
      const manual = Number(($('#manual') || {}).value) || 0;
      const pts = manual > 0 ? manual : Math.round(bill * (Number(S().pointsPerEGP) || 1));
      if (pts <= 0) { U.toast('أدخل قيمة فاتورة أو نقاطًا', 'warn'); return; }
      addTx(c, 'earn', pts, bill ? 'فاتورة ' + U.money(bill, cur()) : 'إضافة يدوية');
      render(); U.toast('تمت إضافة ' + pts + ' نقطة', 'good'); return;
    }
    if (act === 'earn-welcome') {
      if (!c) return;
      const pts = Number(S().welcome) || 0;
      addTx(c, 'earn', pts, 'نقاط ترحيب'); render(); U.toast('تمت إضافة ' + pts + ' نقطة ترحيب', 'good'); return;
    }
    if (act === 'redeem') {
      if (!c) return;
      const r = rewards().find((x) => x.id === id);
      if (!r) return;
      if (c.points < r.cost) { U.toast('النقاط غير كافية', 'warn'); return; }
      if (!(await U.confirm('استبدال «' + r.name + '» بـ' + r.cost + ' نقطة؟', { ok: 'استبدال' }))) return;
      addTx(c, 'redeem', r.cost, r.name);
      render(); U.toast('تم الاستبدال', 'good'); return;
    }
    if (act === 'print-card') { printCard(id); return; }
    if (act === 'del-cust') {
      if (!(await U.confirm('حذف العميل وكل حركاته؟', { ok: 'حذف' }))) return;
      const data = db.get();
      data.customers = data.customers.filter((x) => x.id !== id);
      data.txs = data.txs.filter((t) => t.customerId !== id);
      if (activeId === id) activeId = null;
      db.save(); render(); return;
    }
    if (act === 'export') {
      const rows = [['الاسم', 'الموبايل', 'الكود', 'النقاط', 'إجمالي مكتسب', 'مستبدل', 'آخر زيارة']];
      customers().forEach((x) => rows.push([x.name, x.phone, x.code, x.points, x.totalEarned, x.totalRedeemed, x.lastVisit || '']));
      U.csv(rows, 'loyalty-customers.csv'); return;
    }
    if (act === 'add-reward') { rewardForm(null); return; }
    if (act === 'edit-reward') { rewardForm(id); return; }
    if (act === 'toggle-reward') { const r = rewards().find((x) => x.id === id); r.active = r.active === false; db.save(); render(); return; }
    if (act === 'del-reward') {
      if (!(await U.confirm('حذف المكافأة؟', { ok: 'حذف' }))) return;
      db.get().rewards = rewards().filter((x) => x.id !== id); db.save(); render(); return;
    }
    if (act === 'save-settings') {
      const st = S();
      st.name = $('#s-name').value.trim() || st.name; st.phone = $('#s-phone').value.trim();
      st.currency = $('#s-currency').value.trim() || 'ج.م';
      st.pointsPerEGP = Number($('#s-rate').value) || 1; st.welcome = Number($('#s-welcome').value) || 0;
      st.waTemplate = $('#s-wa').value;
      db.save(); U.toast('تم الحفظ', 'good'); go('dashboard'); return;
    }
    if (act === 'backup') { U.download('loyalty-backup-' + U.todayISO() + '.json', db.exportJSON(), 'application/json'); return; }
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
