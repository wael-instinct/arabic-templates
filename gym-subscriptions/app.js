/* ==========================================================================
   اشتراك — إدارة اشتراكات الجيم والسنتر (بدون سيرفر)
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const U = IB, { $, esc } = U;
  const KEY = 'gym-subscriptions';

  function code6() {
    const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = ''; for (let i = 0; i < 6; i++) s += ch[Math.floor(Math.random() * ch.length)];
    return s;
  }
  function seed() {
    const today = U.todayISO();
    const plans = [
      { id: 'pl-1', name: 'شهري', days: 30, price: 600 },
      { id: 'pl-2', name: '3 شهور', days: 90, price: 1500 },
      { id: 'pl-3', name: '6 شهور', days: 180, price: 2700 },
      { id: 'pl-4', name: 'سنوي', days: 365, price: 4800 }
    ];
    const mk = (name, phone, planId, startOffset, status, payRatio) => {
      const p = plans.find((x) => x.id === planId);
      const start = U.addDays(today, startOffset);
      return {
        id: U.uid('mem'), code: code6(), name, phone, planId, startDate: start,
        endDate: U.addDays(start, p.days), status: status || 'active', frozen: false,
        payments: payRatio === 0 ? [] : [{ id: U.uid('pay'), date: start, amount: Math.round(p.price * payRatio), method: 'كاش' }],
        createdAt: start
      };
    };
    return {
      settings: {
        name: 'جيم باور فيتنس', phone: '01000000000', currency: CFG.currency || 'ج.م',
        waTemplate: 'أهلاً {name}، اشتراكك في {gym} هينتهي يوم {date} ({days} يوم باقي). جدد الآن واحتفظ بمواعيدك. للاستفسار: {phone}.',
        openTime: '07:00', closeTime: '23:00'
      },
      plans,
      members: [
        mk('أحمد سعيد', '01001234567', 'pl-2', -60, 'active', 1),
        mk('منى إبراهيم', '01112223344', 'pl-1', -25, 'active', 1),
        mk('محمود عبد الله', '01223334455', 'pl-1', -40, 'active', 0.5),
        mk('سارة حسن', '01098765432', 'pl-3', -170, 'active', 1),
        mk('كريم فؤاد', '01234567890', 'pl-1', -34, 'active', 1),
        mk('هدى مصطفى', '01155667788', 'pl-2', -88, 'active', 1),
        mk('طارق منير', '01199887766', 'pl-1', -70, 'expired', 1),
        mk('ياسمين علي', '01066554433', 'pl-4', -200, 'active', 1)
      ],
      checkins: [],
      payments: []
    };
  }

  const db = U.Store(KEY, seed());
  const S = () => db.get().settings;
  const members = () => db.get().members;
  const plans = () => db.get().plans;
  const checkins = () => db.get().checkins;
  const cur = () => S().currency || 'ج.م';
  const planById = (id) => plans().find((p) => p.id === id) || { name: '—', days: 30, price: 0 };
  const daysLeft = (m) => U.diffDays(U.todayISO(), m.endDate);
  function stateOf(m) {
    if (m.frozen) return 'frozen';
    return daysLeft(m) < 0 ? 'expired' : 'active';
  }
  const STATE = {
    active: { label: 'نشط', cls: 'good' },
    frozen: { label: 'موقوف', cls: 'info' },
    expired: { label: 'منتهي', cls: 'bad' }
  };
  const paidOf = (m) => U.sum(m.payments || [], 'amount');

  /* ---------------- تنقل ---------------- */
  const NAV = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: '◈', title: 'لوحة التحكم' },
    { id: 'members', label: 'الأعضاء', icon: '☰', title: 'الأعضاء والاشتراكات' },
    { id: 'checkin', label: 'تسجيل حضور', icon: '◎', title: 'تسجيل الحضور' },
    { id: 'plans', label: 'الخطط', icon: '✦', title: 'خطط الاشتراك' },
    { id: 'reports', label: 'التقارير', icon: '▤', title: 'التقارير' },
    { id: 'settings', label: 'الإعدادات', icon: '⚙', title: 'الإعدادات' }
  ];
  let view = 'dashboard';
  let memFilter = { q: '', state: 'all' };

  function buildNav() {
    $('#nav').innerHTML = NAV.map((n) => '<button class="nav-item" data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
    $('#bottomnav').innerHTML = NAV.slice(0, 5).map((n) => '<button data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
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
    else if (view === 'members') el.innerHTML = viewMembers();
    else if (view === 'checkin') el.innerHTML = viewCheckin();
    else if (view === 'plans') el.innerHTML = viewPlans();
    else if (view === 'reports') el.innerHTML = viewReports();
    else if (view === 'settings') el.innerHTML = viewSettings();
    afterRender();
  }

  /* ---------------- لوحة التحكم ---------------- */
  function viewDash() {
    const today = U.todayISO();
    const active = members().filter((m) => stateOf(m) === 'active');
    const expiring = active.filter((m) => daysLeft(m) <= 7);
    const expired = members().filter((m) => stateOf(m) === 'expired');
    const monthPay = U.sum(members(), (m) => U.sum((m.payments || []).filter((p) => U.monthKey(p.date) === U.monthKey(today)), 'amount'));
    const todayIn = checkins().filter((c) => c.date === today);
    const bars = [];
    for (let i = 6; i >= 0; i--) {
      const d = U.addDays(today, -i);
      bars.push({ d, n: checkins().filter((c) => c.date === d).length });
    }
    const maxB = Math.max(1, ...bars.map((b) => b.n));
    return '<div class="grid g4 mb">' +
      '<div class="stat accent"><div class="k">أعضاء نشطون</div><div class="v">' + active.length + '</div><div class="d">من ' + members().length + ' عضو</div></div>' +
      '<div class="stat"><div class="k">اشتراكات تنتهي خلال أسبوع</div><div class="v" style="color:var(--warn)">' + expiring.length + '</div><div class="d">تحتاج تجديد</div></div>' +
      '<div class="stat"><div class="k">إيراد هذا الشهر</div><div class="v">' + U.money(monthPay, cur()) + '</div><div class="d">مدفوعات مسجلة</div></div>' +
      '<div class="stat"><div class="k">حضور اليوم</div><div class="v">' + todayIn.length + '</div><div class="d">' + (todayIn.length ? 'آخر حضور ' + U.timeAr(todayIn[todayIn.length - 1].time) : 'لا حضور بعد') + '</div></div>' +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>تنتهي قريبًا</h3><button class="btn sm primary" data-act="new-member">+ عضو جديد</button></div>' +
        '<div class="list">' + (U.sortBy(expiring, (m) => m.endDate).length ? U.sortBy(expiring, (m) => m.endDate).map((m) =>
          '<div class="list-item"><div class="avatar">' + esc(U.initials(m.name)) + '</div>' +
          '<div style="flex:1;min-width:0"><div class="bold">' + esc(m.name) + '</div><div class="small muted">' + esc(planById(m.planId).name) + ' · ينتهي ' + U.fmtDate(m.endDate) + '</div></div>' +
          '<span class="badge ' + (daysLeft(m) <= 2 ? 'bad' : 'warn') + '">' + Math.max(0, daysLeft(m)) + ' يوم</span>' +
          '<button class="btn sm ok" data-act="renew" data-id="' + m.id + '">تجديد</button></div>').join('') :
          '<div class="empty">لا اشتراكات قريبة الانتهاء</div>') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>حضور آخر 7 أيام</h3></div>' +
        '<div class="bar-row">' + bars.map((b) => '<div class="b"><i style="height:' + Math.round((b.n / maxB) * 100) + '%"></i><span class="tiny muted">' + U.dayName(b.d).replace('ال', '') + '</span><span class="tiny bold">' + b.n + '</span></div>').join('') + '</div>' +
        '<div class="divider"></div>' +
        '<div class="row between"><span class="small muted">منتهية: <b>' + expired.length + '</b></span>' +
        '<button class="btn sm ghost" data-go="checkin">تسجيل حضور</button></div></div>' +
    '</div>';
  }

  /* ---------------- الأعضاء ---------------- */
  function memberCard(m) {
    const st = stateOf(m), d = daysLeft(m), p = planById(m.planId);
    const pct = Math.max(0, Math.min(100, Math.round((d / (p.days || 30)) * 100)));
    return '<div class="mem-card ' + (st === 'expired' ? 'expired' : d <= 7 ? 'expiring' : 'active') + '">' +
      '<div class="mc-top"><div class="avatar">' + esc(U.initials(m.name)) + '</div>' +
      '<div style="flex:1;min-width:0"><div class="mc-name">' + esc(m.name) + '</div>' +
      '<div class="mc-sub num">' + esc(m.phone) + ' · كود ' + esc(m.code) + '</div></div>' +
      '<span class="badge ' + STATE[st].cls + '">' + STATE[st].label + '</span></div>' +
      '<div class="row mt" style="align-items:center;gap:14px">' +
        '<div class="ring" style="--p:' + pct + '"><span>' + (st === 'expired' ? '0%' : pct + '%') + '</span></div>' +
        '<div><div class="days">' + (d < 0 ? 0 : d) + ' <small>يوم متبقي</small></div>' +
        '<div class="tiny muted mt-s">' + esc(p.name) + ' · حتى ' + U.fmtDate(m.endDate) + '</div>' +
        '<div class="tiny muted">مدفوع: ' + U.money(paidOf(m), cur()) + ' / ' + U.money(p.price, cur()) + '</div></div>' +
      '</div>' +
      '<div class="row mt" style="gap:6px">' +
        '<button class="btn sm primary" data-act="renew" data-id="' + m.id + '">تجديد</button>' +
        '<button class="btn sm ghost" data-act="checkin-one" data-id="' + m.id + '">حضور</button>' +
        '<button class="btn sm ghost" data-act="edit-member" data-id="' + m.id + '">تعديل</button>' +
        '<button class="btn sm ghost" data-act="freeze" data-id="' + m.id + '">' + (m.frozen ? 'إلغاء الإيقاف' : 'إيقاف مؤقت') + '</button>' +
        '<button class="btn sm danger" data-act="del-member" data-id="' + m.id + '">حذف</button>' +
      '</div></div>';
  }
  function viewMembers() {
    let rows = members().slice();
    if (memFilter.state !== 'all') rows = rows.filter((m) => stateOf(m) === memFilter.state);
    if (memFilter.q) { const q = memFilter.q.toLowerCase(); rows = rows.filter((m) => (m.name + ' ' + m.phone + ' ' + m.code).toLowerCase().includes(q)); }
    rows = U.sortBy(rows, (m) => m.endDate);
    return '<div class="toolbar">' +
      '<div class="search"><input id="mq" type="search" placeholder="بحث بالاسم أو الموبايل" value="' + esc(memFilter.q) + '"></div>' +
      '<select id="ms" style="max-width:170px"><option value="all">الكل</option>' +
      Object.keys(STATE).map((k) => '<option value="' + k + '"' + (memFilter.state === k ? ' selected' : '') + '>' + STATE[k].label + '</option>').join('') + '</select>' +
      '<div class="spacer"></div>' +
      '<button class="btn sm ghost" data-act="export">CSV</button>' +
      '<button class="btn sm primary" data-act="new-member">+ عضو</button></div>' +
      '<div class="grid auto">' + (rows.length ? rows.map(memberCard).join('') : '<div class="card"><div class="empty">لا أعضاء مطابقين</div></div>') + '</div>';
  }

  function memberForm(id) {
    const m = id ? members().find((x) => x.id === id) : { name: '', phone: '', planId: (plans()[0] || {}).id, startDate: U.todayISO() };
    const m2 = U.modal('<div class="form-grid">' +
      '<div class="field full"><label>الاسم</label><input id="m-name" value="' + esc(m.name) + '"></div>' +
      '<div class="field"><label>الموبايل</label><input id="m-phone" value="' + esc(m.phone) + '"></div>' +
      '<div class="field"><label>الخطة</label><select id="m-plan">' + plans().map((p) => '<option value="' + p.id + '"' + (p.id === m.planId ? ' selected' : '') + '>' + esc(p.name) + ' — ' + p.days + ' يوم — ' + U.money(p.price, cur()) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>تاريخ البداية</label><input type="date" id="m-start" value="' + (m.startDate || U.todayISO()) + '"></div>' +
      (id ? '' : '<div class="field"><label>المدفوع الآن</label><input id="m-paid" type="number" min="0" value="0"></div>') +
      '</div>', { title: id ? 'تعديل عضو' : 'عضو جديد', footer: '<button class="btn primary" data-save>حفظ</button><button class="btn ghost" data-close>إلغاء</button>' });
    m2.el.querySelector('[data-save]').addEventListener('click', () => {
      const name = m2.el.querySelector('#m-name').value.trim();
      const phone = m2.el.querySelector('#m-phone').value.trim();
      if (!name) { U.toast('اكتب الاسم', 'warn'); return; }
      const planId = m2.el.querySelector('#m-plan').value;
      const start = m2.el.querySelector('#m-start').value || U.todayISO();
      const p = planById(planId);
      const data = db.get();
      if (id) {
        const mm = data.members.find((x) => x.id === id);
        Object.assign(mm, { name, phone, planId, startDate: start, endDate: U.addDays(start, p.days) });
      } else {
        const paid = Number(m2.el.querySelector('#m-paid').value) || 0;
        data.members.push({
          id: U.uid('mem'), code: code6(), name, phone, planId, startDate: start, endDate: U.addDays(start, p.days),
          status: 'active', frozen: false, createdAt: U.todayISO(),
          payments: paid ? [{ id: U.uid('pay'), date: U.todayISO(), amount: paid, method: 'كاش' }] : []
        });
      }
      db.save(); m2.close(); render(); U.toast('تم الحفظ', 'good');
    });
  }

  function renewForm(id) {
    const m = members().find((x) => x.id === id);
    const start = daysLeft(m) > 0 ? m.endDate : U.todayISO();
    const mm = U.modal('<div class="col">' +
      '<div class="kv"><span class="k">العضو</span><span class="v">' + esc(m.name) + '</span></div>' +
      '<div class="kv"><span class="k">ينتهي حاليًا</span><span class="v">' + U.fmtDate(m.endDate) + '</span></div>' +
      '<div class="form-grid mt">' +
        '<div class="field"><label>الخطة</label><select id="r-plan">' + plans().map((p) => '<option value="' + p.id + '">' + esc(p.name) + ' — ' + U.money(p.price, cur()) + '</option>').join('') + '</select></div>' +
        '<div class="field"><label>المبلغ المدفوع</label><input id="r-amount" type="number" min="0" value="' + (plans()[0] || {}).price + '"></div>' +
        '<div class="field"><label>طريقة الدفع</label><select id="r-method"><option>كاش</option><option>فودافون كاش</option><option>إنستاباي</option><option>تحويل بنكي</option></select></div>' +
        '<div class="field"><label>تاريخ الدفع</label><input type="date" id="r-date" value="' + U.todayISO() + '"></div>' +
      '</div><div class="small muted">سيبدأ التجديد من ' + U.fmtDate(start) + ' (بعد انتهاء الحالي).</div></div>',
      { title: 'تجديد اشتراك', footer: '<button class="btn primary" data-save>تجديد</button><button class="btn ghost" data-close>إلغاء</button>' });
    mm.el.querySelector('[data-save]').addEventListener('click', () => {
      const planId = mm.el.querySelector('#r-plan').value;
      const amount = Number(mm.el.querySelector('#r-amount').value) || 0;
      const p = planById(planId);
      m.planId = planId; m.startDate = start; m.endDate = U.addDays(start, p.days); m.frozen = false;
      m.payments = m.payments || [];
      m.payments.push({ id: U.uid('pay'), date: mm.el.querySelector('#r-date').value, amount, method: mm.el.querySelector('#r-method').value });
      db.save(); mm.close(); render(); U.toast('تم التجديد حتى ' + U.fmtDate(m.endDate), 'good');
    });
  }

  /* ---------------- الحضور ---------------- */
  function viewCheckin() {
    const today = U.todayISO();
    const todayIn = U.sortBy(checkins().filter((c) => c.date === today), 'time', 'desc');
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>تسجيل حضور</h3><span class="badge acc">' + todayIn.length + ' اليوم</span></div>' +
        '<div class="field"><label>كود العضو أو الموبايل أو الاسم</label>' +
          '<div class="row nowrap"><input id="ci-q" type="search" placeholder="ABC123 / 01xxxxxxxxx" style="flex:1"><button class="btn primary" data-act="ci-find">تسجيل</button></div></div>' +
        '<div class="row mt"><button class="btn ghost" data-act="scan">📷 مسح QR</button></div>' +
        '<div id="scan-holder" class="mt"></div>' +
        '<div class="divider"></div>' +
        '<div class="small muted">الاشتراك المنتهي يظهر بتحذير قبل التسجيل. التسجيل مرة واحدة في اليوم.</div></div>' +
      '<div class="card"><div class="card-h"><h3>حضور اليوم</h3></div>' +
        '<div class="list">' + (todayIn.length ? todayIn.map((c) => {
          const m = members().find((x) => x.id === c.memberId) || { name: 'محذوف' };
          return '<div class="checkin-row"><span class="day-dot"></span><div style="flex:1"><div class="bold">' + esc(m.name) + '</div>' +
            '<div class="tiny muted">' + esc(m.phone || '') + '</div></div><span class="small muted num">' + U.timeAr(c.time) + '</span></div>';
        }).join('') : '<div class="empty">لا حضور مسجل اليوم</div>') + '</div></div></div>';
  }
  function doCheckin(m) {
    if (!m) { U.toast('العضو غير موجود', 'warn'); return; }
    const today = U.todayISO();
    if (checkins().some((c) => c.memberId === m.id && c.date === today)) { U.toast('تم تسجيل حضور ' + m.name + ' اليوم بالفعل', 'warn'); return; }
    const st = stateOf(m);
    if (st === 'expired') { U.toast('اشتراك ' + m.name + ' منتهي — جدّد أولاً', 'bad', 3500); return; }
    if (st === 'frozen') { U.toast('اشتراك ' + m.name + ' موقوف مؤقتًا', 'warn'); return; }
    db.get().checkins.push({ id: U.uid('ci'), memberId: m.id, date: today, time: U.nowTime() });
    db.save(); render(); U.toast('تم تسجيل حضور ' + m.name, 'good');
  }

  /* ---------------- الخطط ---------------- */
  function viewPlans() {
    return '<div class="toolbar"><div class="spacer"></div><button class="btn primary" data-act="new-plan">+ خطة</button></div>' +
      '<div class="grid auto">' + plans().map((p) => {
        const count = members().filter((m) => m.planId === p.id && stateOf(m) === 'active').length;
        return '<div class="card"><div class="card-h"><h3>' + esc(p.name) + '</h3><span class="badge acc">' + p.days + ' يوم</span></div>' +
          '<div class="kv"><span class="k">السعر</span><span class="v">' + U.money(p.price, cur()) + '</span></div>' +
          '<div class="kv"><span class="k">سعر اليوم</span><span class="v">' + U.money(U.round2(p.price / p.days), cur()) + '</span></div>' +
          '<div class="kv"><span class="k">مشتركون نشطون</span><span class="v">' + count + '</span></div>' +
          '<div class="row mt"><button class="btn sm ghost" data-act="edit-plan" data-id="' + p.id + '">تعديل</button>' +
          '<button class="btn sm danger" data-act="del-plan" data-id="' + p.id + '">حذف</button></div></div>';
      }).join('') + '</div>';
  }
  function planForm(id) {
    const p = id ? plans().find((x) => x.id === id) : { name: '', days: 30, price: 500 };
    const m = U.modal('<div class="form-grid"><div class="field full"><label>اسم الخطة</label><input id="p-name" value="' + esc(p.name) + '"></div>' +
      '<div class="field"><label>المدة (يوم)</label><input id="p-days" type="number" min="1" value="' + p.days + '"></div>' +
      '<div class="field"><label>السعر</label><input id="p-price" type="number" min="0" value="' + p.price + '"></div></div>',
      { title: id ? 'تعديل خطة' : 'خطة جديدة', footer: '<button class="btn primary" data-save>حفظ</button><button class="btn ghost" data-close>إلغاء</button>' });
    m.el.querySelector('[data-save]').addEventListener('click', () => {
      const name = m.el.querySelector('#p-name').value.trim();
      const days = Number(m.el.querySelector('#p-days').value) || 30;
      const price = Number(m.el.querySelector('#p-price').value) || 0;
      if (!name) { U.toast('اكتب اسم الخطة', 'warn'); return; }
      const data = db.get();
      if (id) Object.assign(data.plans.find((x) => x.id === id), { name, days, price });
      else data.plans.push({ id: U.uid('pl'), name, days, price });
      db.save(); m.close(); render(); U.toast('تم الحفظ', 'good');
    });
  }

  /* ---------------- التقارير ---------------- */
  function viewReports() {
    const today = U.todayISO();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today + 'T00:00:00'); d.setMonth(d.getMonth() - i);
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      const total = U.sum(members(), (m) => U.sum((m.payments || []).filter((p) => U.monthKey(p.date) === k), 'amount'));
      months.push({ k, label: d.toLocaleDateString('ar-EG', { month: 'long' }), total });
    }
    const maxM = Math.max(1, ...months.map((m) => m.total));
    const allPay = [];
    members().forEach((m) => (m.payments || []).forEach((p) => allPay.push({ ...p, member: m })));
    const recent = U.sortBy(allPay, 'date', 'desc').slice(0, 12);
    const totalRevenue = U.sum(allPay, 'amount');
    return '<div class="grid g3 mb">' +
      '<div class="stat accent"><div class="k">إجمالي الإيراد</div><div class="v">' + U.money(totalRevenue, cur()) + '</div><div class="d">كل المدفوعات</div></div>' +
      '<div class="stat"><div class="k">متوسط الاشتراك</div><div class="v">' + U.money(allPay.length ? U.round2(totalRevenue / Math.max(1, members().length)) : 0, cur()) + '</div><div class="d">لكل عضو</div></div>' +
      '<div class="stat"><div class="k">حضور هذا الشهر</div><div class="v">' + checkins().filter((c) => U.monthKey(c.date) === U.monthKey(today)).length + '</div><div class="d">زيارة</div></div>' +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>الإيراد آخر 6 شهور</h3></div><div class="bar-row">' +
        months.map((m) => '<div class="b"><i style="height:' + Math.round((m.total / maxM) * 100) + '%"></i><span class="tiny muted">' + m.label + '</span><span class="tiny bold">' + Math.round(m.total / 1000) + 'k</span></div>').join('') +
      '</div></div>' +
      '<div class="card"><div class="card-h"><h3>آخر المدفوعات</h3><button class="btn sm ghost" data-act="export-pay">CSV</button></div>' +
        '<div class="table-wrap"><table class="compact"><thead><tr><th>العضو</th><th>المبلغ</th><th>الطريقة</th><th>التاريخ</th></tr></thead><tbody>' +
        recent.map((p) => '<tr><td>' + esc(p.member.name) + '</td><td class="nowrap">' + U.money(p.amount, cur()) + '</td><td>' + esc(p.method) + '</td><td class="nowrap">' + U.fmtDate(p.date) + '</td></tr>').join('') +
        '</tbody></table></div></div></div>';
  }

  /* ---------------- الإعدادات ---------------- */
  function viewSettings() {
    const st = S();
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>بيانات المكان</h3></div><div class="col">' +
        '<div class="field"><label>الاسم</label><input id="s-name" value="' + esc(st.name) + '"></div>' +
        '<div class="form-grid"><div class="field"><label>الهاتف</label><input id="s-phone" value="' + esc(st.phone) + '"></div>' +
        '<div class="field"><label>العملة</label><input id="s-currency" value="' + esc(st.currency) + '"></div></div>' +
        '<div class="form-grid"><div class="field"><label>يفتح</label><input type="time" id="s-open" value="' + esc(st.openTime) + '"></div>' +
        '<div class="field"><label>يقفل</label><input type="time" id="s-close" value="' + esc(st.closeTime) + '"></div></div>' +
        '<div class="field"><label>رسالة تجديد واتساب</label><textarea id="s-wa">' + esc(st.waTemplate) + '</textarea><span class="hint">{name} {gym} {date} {days} {phone}</span></div>' +
        '<button class="btn primary" data-act="save-settings">حفظ</button></div></div>' +
      '<div class="card"><div class="card-h"><h3>البيانات</h3></div>' +
        '<div class="row"><button class="btn ghost" data-act="backup">نسخة احتياطية</button>' +
        '<label class="btn ghost" style="cursor:pointer">استعادة<input type="file" id="restore" accept="application/json" hidden></label></div>' +
        '<div class="divider"></div><button class="btn danger" data-act="reset">إعادة بيانات العرض</button>' +
        '<div class="small muted mt-s">البيانات محفوظة في هذا المتصفح — اعمل نسخة احتياطية دوريًا.</div></div></div>';
  }

  /* ---------------- ماسح ---------------- */
  let scanning = false;
  async function startScan() {
    const holder = $('#scan-holder');
    if (!holder) return;
    holder.innerHTML = '<div class="scan-frame"><video id="scan-video" playsinline muted></video></div>';
    const video = $('#scan-video');
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
    catch (e) { holder.innerHTML = '<div class="empty">تعذر فتح الكاميرا</div>'; return; }
    video.srcObject = stream; await video.play(); scanning = true;
    const stop = () => { scanning = false; stream.getTracks().forEach((t) => t.stop()); };
    if ('BarcodeDetector' in window) {
      const det = new window.BarcodeDetector({ formats: ['qr_code'] });
      const loop = async () => {
        if (!scanning) return;
        try { const c = await det.detect(video); if (c && c.length) { onScan(c[0].rawValue); stop(); return; } } catch (e) {}
        setTimeout(loop, 350);
      };
      loop();
    } else if (window.ZXing && window.ZXing.BrowserQRCodeReader) {
      const reader = new window.ZXing.BrowserQRCodeReader();
      reader.decodeFromVideoDevice(null, video, (res) => { if (res && scanning) { onScan(res.getText()); stop(); reader.reset(); } }).catch(() => {});
    } else { holder.innerHTML = '<div class="empty">المتصفح لا يدعم قراءة QR</div>'; stop(); }
  }
  function onScan(raw) {
    const code = String(raw || '').replace(/^GYM:/, '').trim();
    const m = members().find((x) => x.code.toLowerCase() === code.toLowerCase());
    if (!m) { U.toast('كود غير معروف', 'bad'); return; }
    doCheckin(m);
  }

  /* ---------------- أحداث ---------------- */
  function afterRender() {
    if (view === 'members') {
      const q = $('#mq');
      if (q) q.addEventListener('input', U.debounce(() => { memFilter.q = q.value; render(); const n = $('#mq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250));
      const s = $('#ms'); if (s) s.addEventListener('change', () => { memFilter.state = s.value; render(); });
    }
    if (view === 'checkin') {
      const q = $('#ci-q');
      if (q) q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const m = members().find((x) => x.code.toLowerCase() === q.value.trim().toLowerCase() || U.digits(x.phone) === U.digits(q.value) || x.name.includes(q.value.trim())); doCheckin(m); } });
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
    const mem = id ? members().find((x) => x.id === id) : null;
    if (act === 'new-member') { memberForm(null); return; }
    if (act === 'edit-member') { memberForm(id); return; }
    if (act === 'renew') { renewForm(id); return; }
    if (act === 'freeze') { mem.frozen = !mem.frozen; db.save(); render(); U.toast(mem.frozen ? 'تم الإيقاف المؤقت' : 'تم إلغاء الإيقاف', 'good'); return; }
    if (act === 'checkin-one') { doCheckin(mem); return; }
    if (act === 'del-member') {
      if (!(await U.confirm('حذف العضو وكل سجلاته؟', { ok: 'حذف' }))) return;
      const data = db.get();
      data.members = data.members.filter((x) => x.id !== id);
      data.checkins = data.checkins.filter((c) => c.memberId !== id);
      db.save(); render(); return;
    }
    if (act === 'ci-find') {
      const q = $('#ci-q').value.trim();
      const m = members().find((x) => x.code.toLowerCase() === q.toLowerCase() || U.digits(x.phone) === U.digits(q) || x.name.includes(q));
      doCheckin(m); return;
    }
    if (act === 'scan') { startScan(); return; }
    if (act === 'new-plan') { planForm(null); return; }
    if (act === 'edit-plan') { planForm(id); return; }
    if (act === 'del-plan') {
      if (members().some((m) => m.planId === id)) { U.toast('الخطة مستخدمة من أعضاء', 'warn'); return; }
      if (!(await U.confirm('حذف الخطة؟', { ok: 'حذف' }))) return;
      db.get().plans = plans().filter((p) => p.id !== id); db.save(); render(); return;
    }
    if (act === 'export') {
      const rows = [['الاسم', 'الموبايل', 'الكود', 'الخطة', 'البداية', 'النهاية', 'الحالة', 'المدفوع']];
      members().forEach((m) => rows.push([m.name, m.phone, m.code, planById(m.planId).name, m.startDate, m.endDate, STATE[stateOf(m)].label, paidOf(m)]));
      U.csv(rows, 'members.csv'); return;
    }
    if (act === 'export-pay') {
      const rows = [['العضو', 'المبلغ', 'الطريقة', 'التاريخ']];
      members().forEach((m) => (m.payments || []).forEach((p) => rows.push([m.name, p.amount, p.method, p.date])));
      U.csv(rows, 'payments.csv'); return;
    }
    if (act === 'save-settings') {
      const st = S();
      st.name = $('#s-name').value.trim() || st.name; st.phone = $('#s-phone').value.trim();
      st.currency = $('#s-currency').value.trim() || 'ج.م';
      st.openTime = $('#s-open').value; st.closeTime = $('#s-close').value; st.waTemplate = $('#s-wa').value;
      db.save(); U.toast('تم الحفظ', 'good'); go('dashboard'); return;
    }
    if (act === 'backup') { U.download('gym-backup-' + U.todayISO() + '.json', db.exportJSON(), 'application/json'); return; }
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
