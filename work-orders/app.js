/* ==========================================================================
   أمر شغل — أوامر شغل وصيانة للورش والفنيين (بدون سيرفر)
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const U = IB, { $, esc } = U;
  const KEY = 'work-orders';

  const STATUS = {
    new: { l: 'جديد', c: 'info' },
    progress: { l: 'جاري', c: 'acc' },
    waiting: { l: 'بانتظار قطعة', c: 'warn' },
    done: { l: 'منتهي', c: 'good' },
    delivered: { l: 'تم التسليم', c: 'muted' }
  };
  const PRIO = { high: 'عالي', mid: 'متوسط', low: 'منخفض' };

  function seed() {
    const t = U.todayISO();
    const clients = [
      { id: 'cl-1', name: 'م. أحمد سعيد', phone: '01001234567', address: 'العمرانية، الجيزة' },
      { id: 'cl-2', name: 'شركة النور للتصوير', phone: '01112223344', address: 'الدقي، الجيزة' },
      { id: 'cl-3', name: 'منى إبراهيم', phone: '01223334455', address: 'فيصل، الجيزة' },
      { id: 'cl-4', name: 'مطعم بيت الكشري', phone: '01098765432', address: 'المهندسين' }
    ];
    const job = (no, clientId, title, desc, status, prio, tech, due, labor, parts, created) => ({
      id: U.uid('wo'), no, clientId, title, desc, status, prio, tech, dueDate: due,
      labor, parts, notes: '', createdAt: created, events: [{ at: created, text: 'تم إنشاء أمر الشغل' }]
    });
    const jobs = [
      job(1001, 'cl-1', 'صيانة تكييف سبليت', 'التكييف لا يبرد + صوت عالي من الوحدة الخارجية', 'progress', 'high', 'محمد الفني', U.addDays(t, 1), 250,
        [{ name: 'شحن فريون R410', qty: 1, cost: 380 }, { name: 'كابستور', qty: 1, cost: 120 }], U.addDays(t, -2)),
      job(1002, 'cl-2', 'تركيب إضاءة استوديو', 'تركيب 6 كشافات LED مع دايمر', 'new', 'mid', 'أحمد الكهربائي', U.addDays(t, 3), 600,
        [{ name: 'كشاف LED 100W', qty: 6, cost: 240 }], U.addDays(t, -1)),
      job(1003, 'cl-3', 'تسليك مواسير مطبخ', 'انسداد متكرر في الحوض', 'waiting', 'mid', 'محمود السباك', U.addDays(t, 0), 200,
        [{ name: 'سيفون', qty: 1, cost: 90 }], U.addDays(t, -4)),
      job(1004, 'cl-4', 'صيانة ثلاجة عرض', 'الثلاجة تفصل بعد ساعة تشغيل', 'done', 'high', 'محمد الفني', U.addDays(t, -1), 350,
        [{ name: 'ثرموستات', qty: 1, cost: 210 }], U.addDays(t, -6)),
      job(1005, 'cl-1', 'صيانة غسالة أطباق', 'تسريب مياه من الباب', 'delivered', 'low', 'أحمد الكهربائي', U.addDays(t, -8), 180,
        [{ name: 'جوان الباب', qty: 1, cost: 140 }], U.addDays(t, -12)),
      job(1006, 'cl-2', 'تركيب كاميرات مراقبة', '4 كاميرات + DVR', 'new', 'high', 'محمود السباك', U.addDays(t, 5), 900,
        [{ name: 'كاميرا HDCVI', qty: 4, cost: 320 }, { name: 'DVR 4 قنوات', qty: 1, cost: 950 }], t)
    ];
    return {
      settings: { company: 'ورشة الإتقان للصيانة', phone: '01000000000', currency: CFG.currency || 'ج.م', waTemplate: 'أهلاً {name}، تحديث أمر الشغل #{no}: {status}. للاستفسار {phone}.' },
      clients, jobs, counter: 1006
    };
  }

  const db = U.Store(KEY, seed());
  const S = () => db.get().settings;
  const jobs = () => db.get().jobs;
  const clients = () => db.get().clients;
  const cur = () => S().currency || 'ج.م';
  const clientOf = (id) => clients().find((c) => c.id === id) || { name: 'عميل', phone: '' };
  const partsTotal = (j) => U.sum(j.parts || [], (p) => p.qty * p.cost);
  const jobTotal = (j) => U.round2((Number(j.labor) || 0) + partsTotal(j));

  const NAV = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: '◈', title: 'لوحة التحكم' },
    { id: 'board', label: 'أوامر الشغل', icon: '▤', title: 'أوامر الشغل' },
    { id: 'new', label: 'أمر جديد', icon: '＋', title: 'أمر شغل جديد' },
    { id: 'clients', label: 'العملاء', icon: '☺', title: 'العملاء' },
    { id: 'settings', label: 'الإعدادات', icon: '⚙', title: 'الإعدادات' }
  ];
  let view = 'dashboard';
  let ed = null;

  function buildNav() {
    $('#nav').innerHTML = NAV.map((n) => '<button class="nav-item" data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
    $('#bottomnav').innerHTML = NAV.map((n) => '<button data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
  }
  function go(v) {
    view = v;
    const item = NAV.find((n) => n.id === v) || NAV[0];
    $('#viewTitle').textContent = item.title;
    $('#viewSub').textContent = S().company + ' · ' + U.fmtDateLong(U.todayISO());
    U.$$('[data-go]').forEach((b) => b.classList.toggle('active', b.dataset.go === view));
    render(); window.scrollTo({ top: 0 });
  }
  function render() {
    const el = $('#view');
    if (view === 'dashboard') el.innerHTML = viewDash();
    else if (view === 'board') el.innerHTML = viewBoard();
    else if (view === 'new') el.innerHTML = viewEditor();
    else if (view === 'clients') el.innerHTML = viewClients();
    else if (view === 'settings') el.innerHTML = viewSettings();
    afterRender();
  }

  function viewDash() {
    const t = U.todayISO();
    const open = jobs().filter((j) => j.status !== 'delivered');
    const overdue = open.filter((j) => j.dueDate && j.dueDate < t);
    const month = jobs().filter((j) => U.monthKey(j.createdAt) === U.monthKey(t));
    const revenue = U.sum(jobs().filter((j) => j.status === 'done' || j.status === 'delivered'), jobTotal);
    return '<div class="grid g4 mb">' +
      '<div class="stat accent"><div class="k">أوامر مفتوحة</div><div class="v">' + open.length + '</div><div class="d">' + jobs().length + ' إجمالًا</div></div>' +
      '<div class="stat"><div class="k">متأخرة</div><div class="v" style="color:var(--bad)">' + overdue.length + '</div><div class="d">تجاوزت الموعد</div></div>' +
      '<div class="stat"><div class="k">أوامر هذا الشهر</div><div class="v">' + month.length + '</div><div class="d">جديدة</div></div>' +
      '<div class="stat"><div class="k">قيمة الأعمال المنتهية</div><div class="v">' + U.money(revenue, cur()) + '</div><div class="d">قطع + مصنعية</div></div>' +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>مطلوب اليوم</h3><button class="btn sm primary" data-go="new">+ أمر</button></div>' +
        '<div class="list">' + (open.filter((j) => j.dueDate && j.dueDate <= U.addDays(t, 1)).length ?
          U.sortBy(open.filter((j) => j.dueDate && j.dueDate <= U.addDays(t, 1)), 'dueDate').map((j) =>
            '<div class="list-item"><span class="prio ' + (j.prio === 'high' ? 'high' : j.prio === 'mid' ? 'mid' : 'low') + '"></span>' +
            '<div style="flex:1;min-width:0"><div class="bold">' + esc(j.title) + '</div><div class="small muted">' + esc(clientOf(j.clientId).name) + ' · ' + esc(j.tech) + '</div></div>' +
            '<span class="badge ' + (j.dueDate < t ? 'bad' : 'warn') + '">' + U.fmtDate(j.dueDate) + '</span>' +
            '<button class="btn sm ghost" data-act="open" data-id="' + j.id + '">فتح</button></div>').join('') :
          '<div class="empty">لا أوامر مستحقة اليوم</div>') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>حسب الفني</h3></div>' +
        (() => {
          const byTech = {};
          open.forEach((j) => { byTech[j.tech || 'غير محدد'] = (byTech[j.tech || 'غير محدد'] || 0) + 1; });
          const keys = Object.keys(byTech);
          return keys.length ? keys.map((k) => '<div class="kv"><span class="k">' + esc(k) + '</span><span class="v">' + byTech[k] + ' أمر</span></div>').join('') : '<div class="empty">لا أوامر</div>';
        })() +
        '<div class="divider"></div>' +
        '<div class="row between small"><span>منتهي: <b>' + jobs().filter((j) => j.status === 'done').length + '</b></span>' +
        '<span>مسلَّم: <b>' + jobs().filter((j) => j.status === 'delivered').length + '</b></span></div></div>' +
    '</div>';
  }

  function viewBoard() {
    return '<div class="toolbar"><div class="spacer"></div><button class="btn sm ghost" data-act="export">CSV</button>' +
      '<button class="btn sm primary" data-go="new">+ أمر شغل</button></div>' +
      '<div class="kanban">' + ['new', 'progress', 'waiting', 'done'].map((st) =>
        '<div class="kcol"><h4><span>' + STATUS[st].l + '</span><span>' + jobs().filter((j) => j.status === st).length + '</span></h4>' +
        jobs().filter((j) => j.status === st).map((j) => '<div class="job" data-act="open" data-id="' + j.id + '">' +
          '<div class="t">' + esc(j.title) + '</div>' +
          '<div class="m">' + esc(clientOf(j.clientId).name) + '</div>' +
          '<div class="foot"><span class="row" style="gap:5px"><span class="prio ' + (j.prio === 'high' ? 'high' : j.prio === 'mid' ? 'mid' : 'low') + '"></span>' + esc(j.tech || '-') + '</span>' +
          '<span>' + U.money(jobTotal(j), cur()) + '</span></div></div>').join('') +
        '</div>').join('') + '</div>' +
      '<div class="row mt small muted"><span>اضغط على أي أمر لفتحه وتغيير حالته.</span></div>';
  }

  function viewEditor() {
    if (!ed) ed = { id: null, clientId: (clients()[0] || {}).id, title: '', desc: '', status: 'new', prio: 'mid', tech: '', dueDate: U.addDays(U.todayISO(), 2), labor: 0, parts: [{ name: '', qty: 1, cost: 0 }], notes: '' };
    const isNew = !ed.id;
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>' + (isNew ? 'أمر شغل جديد' : 'أمر #' + ed.no) + '</h3>' +
        (ed.id ? '<span class="badge ' + STATUS[ed.status].c + '">' + STATUS[ed.status].l + '</span>' : '') + '</div>' +
        '<div class="col">' +
          '<div class="field"><label>العميل</label><div class="row nowrap"><select id="e-client" style="flex:1">' +
            clients().map((c) => '<option value="' + c.id + '"' + (c.id === ed.clientId ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') +
          '</select><button class="btn sm ghost" data-act="quick-client">+</button></div></div>' +
          '<div class="field"><label>عنوان العطل / المهمة</label><input id="e-title" value="' + esc(ed.title) + '" placeholder="مثال: صيانة تكييف سبليت"></div>' +
          '<div class="field"><label>الوصف</label><textarea id="e-desc">' + esc(ed.desc) + '</textarea></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label>الفني</label><input id="e-tech" value="' + esc(ed.tech) + '"></div>' +
            '<div class="field"><label>الموعد</label><input type="date" id="e-due" value="' + (ed.dueDate || '') + '"></div>' +
            '<div class="field"><label>الأولوية</label><select id="e-prio">' + Object.keys(PRIO).map((k) => '<option value="' + k + '"' + (ed.prio === k ? ' selected' : '') + '>' + PRIO[k] + '</option>').join('') + '</select></div>' +
            '<div class="field"><label>الحالة</label><select id="e-status">' + Object.keys(STATUS).map((k) => '<option value="' + k + '"' + (ed.status === k ? ' selected' : '') + '>' + STATUS[k].l + '</option>').join('') + '</select></div>' +
          '</div>' +
          '<div class="field"><label>المصنعية</label><input id="e-labor" type="number" min="0" value="' + (ed.labor || 0) + '"></div>' +
        '</div></div>' +
      '<div class="col">' +
        '<div class="card"><div class="card-h"><h3>قطع الغيار</h3><button class="btn sm ghost" data-act="add-part">+ قطعة</button></div>' +
          '<div class="table-wrap"><table class="parts-table"><thead><tr><th>القطعة</th><th style="width:70px">عدد</th><th style="width:100px">تكلفة</th><th style="width:90px">إجمالي</th><th></th></tr></thead><tbody>' +
          (ed.parts || []).map((p, i) => '<tr><td><input type="text" data-pf="name" data-i="' + i + '" value="' + esc(p.name) + '"></td>' +
            '<td><input type="number" min="1" data-pf="qty" data-i="' + i + '" value="' + p.qty + '"></td>' +
            '<td><input type="number" min="0" data-pf="cost" data-i="' + i + '" value="' + p.cost + '"></td>' +
            '<td class="nowrap">' + U.money(p.qty * p.cost, cur()) + '</td>' +
            '<td><button class="btn sm danger" data-act="del-part" data-i="' + i + '">×</button></td></tr>').join('') +
          '</tbody></table></div>' +
          '<div class="divider"></div>' +
          '<div class="kv"><span class="k">قطع الغيار</span><span class="v">' + U.money(partsTotal(ed), cur()) + '</span></div>' +
          '<div class="kv"><span class="k">المصنعية</span><span class="v">' + U.money(ed.labor || 0, cur()) + '</span></div>' +
          '<div class="kv"><span class="k bold">الإجمالي</span><span class="v grand" style="font-size:18px;color:var(--acc)">' + U.money(jobTotal(ed), cur()) + '</span></div>' +
          '<div class="row mt"><button class="btn primary" data-act="save-job">حفظ</button>' +
          (ed.id ? '<button class="btn ghost" data-act="print-job" data-id="' + ed.id + '">طباعة أمر الشغل</button>' : '') + '</div>' +
        '</div>' +
        (ed.id ? '<div class="card"><div class="card-h"><h3>سجل الحالة</h3></div><div class="timeline">' +
          (ed.events || []).map((ev) => '<div class="ev"><b>' + U.fmtDate(ev.at) + '</b> — ' + esc(ev.text) + '</div>').join('') + '</div></div>' : '') +
      '</div></div>';
  }

  function collect() {
    if (!ed) return;
    const g = (sel) => { const e = $(sel); return e ? e.value : ''; };
    ed.clientId = g('#e-client') || ed.clientId;
    ed.title = g('#e-title'); ed.desc = g('#e-desc'); ed.tech = g('#e-tech');
    ed.dueDate = g('#e-due'); ed.prio = g('#e-prio') || 'mid'; ed.status = g('#e-status') || 'new';
    ed.labor = Number(g('#e-labor')) || 0;
    U.$$('[data-pf]').forEach((inp) => {
      const i = Number(inp.dataset.i), f = inp.dataset.pf;
      if (!ed.parts[i]) return;
      ed.parts[i][f] = f === 'name' ? inp.value : (Number(inp.value) || 0);
    });
  }
  function saveJob() {
    collect();
    if (!ed.title.trim()) { U.toast('اكتب عنوان المهمة', 'warn'); return; }
    const data = db.get();
    if (ed.id) {
      const old = data.jobs.find((j) => j.id === ed.id);
      if (old.status !== ed.status) { ed.events = (old.events || []).concat({ at: U.todayISO(), text: 'تغيير الحالة إلى ' + STATUS[ed.status].l }); }
      Object.assign(old, ed, { parts: ed.parts.filter((p) => p.name || p.cost) });
    } else {
      data.counter = (data.counter || 1000) + 1;
      const j = Object.assign({}, ed, {
        id: U.uid('wo'), no: data.counter, createdAt: U.todayISO(),
        parts: ed.parts.filter((p) => p.name || p.cost),
        events: [{ at: U.todayISO(), text: 'تم إنشاء أمر الشغل' }]
      });
      data.jobs.unshift(j);
    }
    db.save(); U.toast('تم الحفظ', 'good'); ed = null; go('board');
  }

  function printJob(j) {
    const c = clientOf(j.clientId);
    const html = '<div class="sheet"><div style="display:flex;justify-content:space-between;border-bottom:3px solid #111;padding-bottom:10px">' +
      '<div><h2 style="margin:0">' + esc(S().company) + '</h2><div style="font-size:12px;color:#555">' + esc(S().phone) + '</div></div>' +
      '<div style="text-align:left"><div style="font-weight:800;font-size:18px">أمر شغل #' + j.no + '</div>' +
      '<div style="font-size:12px">' + U.fmtDate(j.createdAt) + '</div></div></div>' +
      '<table style="width:100%;margin-top:14px;font-size:13px"><tr><td style="padding:4px 0"><b>العميل:</b> ' + esc(c.name) + '</td>' +
      '<td><b>الهاتف:</b> ' + esc(c.phone) + '</td></tr>' +
      '<tr><td><b>العنوان:</b> ' + esc(c.address || '') + '</td><td><b>الفني:</b> ' + esc(j.tech || '') + '</td></tr>' +
      '<tr><td><b>الموعد:</b> ' + U.fmtDate(j.dueDate) + '</td><td><b>الحالة:</b> ' + STATUS[j.status].l + '</td></tr></table>' +
      '<h3 style="margin:16px 0 6px">' + esc(j.title) + '</h3><div style="font-size:13px">' + esc(j.desc) + '</div>' +
      '<table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:12.5px"><thead><tr>' +
      ['القطعة', 'العدد', 'التكلفة', 'الإجمالي'].map((h) => '<th style="border:1px solid #bbb;padding:6px;background:#f2f2f2;text-align:right">' + h + '</th>').join('') +
      '</tr></thead><tbody>' + (j.parts || []).map((p) => '<tr>' +
        [esc(p.name), p.qty, U.money(p.cost, ''), U.money(p.qty * p.cost, '')].map((v) => '<td style="border:1px solid #bbb;padding:6px">' + v + '</td>').join('') + '</tr>').join('') +
      '</tbody></table>' +
      '<div style="margin-top:12px;font-size:13px"><div>قطع الغيار: <b>' + U.money(partsTotal(j), cur()) + '</b></div>' +
      '<div>المصنعية: <b>' + U.money(j.labor, cur()) + '</b></div>' +
      '<div style="font-size:16px;margin-top:4px">الإجمالي: <b>' + U.money(jobTotal(j), cur()) + '</b></div></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:30px;font-size:12px">' +
      '<div>توقيع العميل: ______________</div><div>توقيع الفني: ______________</div></div></div>';
    U.printSection(html, { title: 'أمر شغل ' + j.no });
  }

  function viewClients() {
    return '<div class="toolbar"><div class="spacer"></div><button class="btn sm primary" data-act="add-client">+ عميل</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr><th>العميل</th><th>الهاتف</th><th>العنوان</th><th>أوامر</th><th>قيمة الأعمال</th><th></th></tr></thead><tbody>' +
      clients().map((c) => { const js = jobs().filter((j) => j.clientId === c.id);
        return '<tr><td class="bold">' + esc(c.name) + '</td><td class="num">' + esc(c.phone) + '</td><td class="small">' + esc(c.address || '-') + '</td>' +
          '<td>' + js.length + '</td><td class="nowrap">' + U.money(U.sum(js, jobTotal), cur()) + '</td>' +
          '<td><div class="t-actions"><button class="btn sm ghost" data-act="edit-client" data-id="' + c.id + '">تعديل</button>' +
          '<button class="btn sm danger" data-act="del-client" data-id="' + c.id + '">حذف</button></div></td></tr>'; }).join('') +
      '</tbody></table></div></div>';
  }
  function clientForm(id) {
    const c = id ? clients().find((x) => x.id === id) : { name: '', phone: '', address: '' };
    const m = U.modal('<div class="form-grid"><div class="field full"><label>الاسم</label><input id="c-name" value="' + esc(c.name) + '"></div>' +
      '<div class="field"><label>الهاتف</label><input id="c-phone" value="' + esc(c.phone) + '"></div>' +
      '<div class="field full"><label>العنوان</label><input id="c-address" value="' + esc(c.address) + '"></div></div>',
      { title: id ? 'تعديل عميل' : 'عميل جديد', footer: '<button class="btn primary" data-save>حفظ</button><button class="btn ghost" data-close>إلغاء</button>' });
    m.el.querySelector('[data-save]').addEventListener('click', () => {
      const name = m.el.querySelector('#c-name').value.trim();
      if (!name) { U.toast('اكتب الاسم', 'warn'); return; }
      const obj = { name, phone: m.el.querySelector('#c-phone').value.trim(), address: m.el.querySelector('#c-address').value.trim() };
      const data = db.get();
      if (id) Object.assign(data.clients.find((x) => x.id === id), obj);
      else data.clients.push(Object.assign({ id: U.uid('cl') }, obj));
      db.save(); m.close(); render(); U.toast('تم الحفظ', 'good');
    });
  }

  function viewSettings() {
    const st = S();
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>بيانات الورشة</h3></div><div class="col">' +
        '<div class="field"><label>الاسم</label><input id="s-company" value="' + esc(st.company) + '"></div>' +
        '<div class="form-grid"><div class="field"><label>الهاتف</label><input id="s-phone" value="' + esc(st.phone) + '"></div>' +
        '<div class="field"><label>العملة</label><input id="s-currency" value="' + esc(st.currency) + '"></div></div>' +
        '<div class="field"><label>رسالة تحديث واتساب</label><textarea id="s-wa">' + esc(st.waTemplate) + '</textarea><span class="hint">{name} {no} {status} {phone}</span></div>' +
        '<button class="btn primary" data-act="save-settings">حفظ</button></div></div>' +
      '<div class="card"><div class="card-h"><h3>البيانات</h3></div>' +
        '<div class="row"><button class="btn ghost" data-act="backup">نسخة احتياطية</button>' +
        '<label class="btn ghost" style="cursor:pointer">استعادة<input type="file" id="restore" accept="application/json" hidden></label></div>' +
        '<div class="divider"></div><button class="btn danger" data-act="reset">إعادة بيانات العرض</button></div></div>';
  }

  function afterRender() {
    if (view === 'new' || (view === 'board' && false)) { /* editor */ }
    if (view === 'new') {
      U.$$('[data-pf]').forEach((inp) => inp.addEventListener('change', () => { collect(); render(); }));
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
    if (act === 'open') { ed = JSON.parse(JSON.stringify(jobs().find((j) => j.id === id))); go('new'); return; }
    if (act === 'add-part') { collect(); ed.parts.push({ name: '', qty: 1, cost: 0 }); render(); return; }
    if (act === 'del-part') { collect(); ed.parts.splice(Number(btn.dataset.i), 1); if (!ed.parts.length) ed.parts.push({ name: '', qty: 1, cost: 0 }); render(); return; }
    if (act === 'save-job') { saveJob(); return; }
    if (act === 'print-job') { printJob(jobs().find((j) => j.id === id)); return; }
    if (act === 'quick-client') { clientForm(null); return; }
    if (act === 'add-client') { clientForm(null); return; }
    if (act === 'edit-client') { clientForm(id); return; }
    if (act === 'del-client') {
      if (jobs().some((j) => j.clientId === id)) { U.toast('العميل مرتبط بأوامر شغل', 'warn'); return; }
      if (!(await U.confirm('حذف العميل؟', { ok: 'حذف' }))) return;
      db.get().clients = clients().filter((c) => c.id !== id); db.save(); render(); return;
    }
    if (act === 'export') {
      const rows = [['رقم', 'التاريخ', 'العميل', 'المهمة', 'الفني', 'الحالة', 'الموعد', 'قطع', 'مصنعية', 'الإجمالي']];
      jobs().forEach((j) => rows.push([j.no, j.createdAt, clientOf(j.clientId).name, j.title, j.tech, STATUS[j.status].l, j.dueDate, partsTotal(j), j.labor, jobTotal(j)]));
      U.csv(rows, 'work-orders.csv'); return;
    }
    if (act === 'save-settings') {
      const st = S();
      st.company = $('#s-company').value.trim() || st.company; st.phone = $('#s-phone').value.trim();
      st.currency = $('#s-currency').value.trim() || 'ج.م'; st.waTemplate = $('#s-wa').value;
      db.save(); U.toast('تم الحفظ', 'good'); go('dashboard'); return;
    }
    if (act === 'backup') { U.download('workorders-backup-' + U.todayISO() + '.json', db.exportJSON(), 'application/json'); return; }
    if (act === 'reset') {
      if (!(await U.confirm('استبدال البيانات ببيانات العرض؟', { ok: 'استبدال' }))) return;
      db.importJSON(JSON.stringify({ data: seed() })); ed = null; U.toast('تمت إعادة بيانات العرض', 'good'); go('dashboard'); return;
    }
  });

  buildNav();
  go('dashboard');
  U.registerSW('sw.js');
  if (CFG.piAppId && window.PiBridge) PiBridge.init(CFG).then(() => PiBridge.badge($('#piBadge')));
})();
