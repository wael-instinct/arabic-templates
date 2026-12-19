/* ==========================================================================
   مقايسة — حاسبة تكاليف مقاولات وجداول كميات (بدون سيرفر)
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const U = IB, { $, esc } = U;
  const KEY = 'construction-cost';

  function seed() {
    const t = U.todayISO();
    const lib = [
      { id: 'li-1', name: 'محارة أسمنتية (وشين)', unit: 'م²', price: 130, cat: 'محارة ودهانات' },
      { id: 'li-2', name: 'دهان بلاستيك (وشين)', unit: 'م²', price: 95, cat: 'محارة ودهانات' },
      { id: 'li-3', name: 'سيراميك أرضيات شامل التركيب', unit: 'م²', price: 320, cat: 'أرضيات' },
      { id: 'li-4', name: 'بورسلين 60×60', unit: 'م²', price: 480, cat: 'أرضيات' },
      { id: 'li-5', name: 'نجارة أبواب خشب موسكي', unit: 'باب', price: 3200, cat: 'نجارة' },
      { id: 'li-6', name: 'مطبخ ألوميتال (متر طولي)', unit: 'م.ط', price: 4500, cat: 'نجارة' },
      { id: 'li-7', name: 'أعمال كهرباء (نقطة)', unit: 'نقطة', price: 380, cat: 'كهرباء' },
      { id: 'li-8', name: 'أعمال سباكة (نقطة)', unit: 'نقطة', price: 420, cat: 'سباكة' },
      { id: 'li-9', name: 'خرسانة مسلحة للأسقف', unit: 'م³', price: 5200, cat: 'أعمال مدنية' },
      { id: 'li-10', name: 'مباني طوب طفلي', unit: 'م²', price: 210, cat: 'أعمال مدنية' }
    ];
    const proj = (name, client, area, items, rates, date) => ({ id: U.uid('pj'), name, client, area, items, rates, date, notes: '', createdAt: date });
    const rates = { labor: 0, overhead: 8, profit: 15, vat: 14 };
    return {
      settings: { company: 'مكتب البناء الحديث للمقاولات', phone: '01000000000', currency: CFG.currency || 'ج.م', rates },
      library: lib,
      projects: [
        proj('تشطيب شقة 120م — العمرانية', 'م. أحمد سعيد', 120, [
          { name: 'محارة أسمنتية (وشين)', unit: 'م²', qty: 260, price: 130, cat: 'محارة ودهانات' },
          { name: 'دهان بلاستيك (وشين)', unit: 'م²', qty: 260, price: 95, cat: 'محارة ودهانات' },
          { name: 'سيراميك أرضيات شامل التركيب', unit: 'م²', qty: 110, price: 320, cat: 'أرضيات' },
          { name: 'أعمال كهرباء (نقطة)', unit: 'نقطة', qty: 45, price: 380, cat: 'كهرباء' },
          { name: 'أعمال سباكة (نقطة)', unit: 'نقطة', qty: 22, price: 420, cat: 'سباكة' }
        ], { labor: 0, overhead: 8, profit: 15, vat: 14 }, U.addDays(t, -12)),
        proj('ترميم فيلا — الشيخ زايد', 'شركة النخبة للتطوير', 320, [
          { name: 'خرسانة مسلحة للأسقف', unit: 'م³', qty: 28, price: 5200, cat: 'أعمال مدنية' },
          { name: 'مباني طوب طفلي', unit: 'م²', qty: 180, price: 210, cat: 'أعمال مدنية' },
          { name: 'بورسلين 60×60', unit: 'م²', qty: 240, price: 480, cat: 'أرضيات' },
          { name: 'نجارة أبواب خشب موسكي', unit: 'باب', qty: 8, price: 3200, cat: 'نجارة' }
        ], { labor: 0, overhead: 10, profit: 18, vat: 14 }, U.addDays(t, -4))
      ]
    };
  }

  const db = U.Store(KEY, seed());
  const S = () => db.get().settings;
  const projects = () => db.get().projects;
  const lib = () => db.get().library;
  const cur = () => S().currency || 'ج.م';

  function calc(p) {
    const direct = U.sum(p.items || [], (i) => (Number(i.qty) || 0) * (Number(i.price) || 0));
    const r = p.rates || S().rates || {};
    const overhead = U.round2(direct * (Number(r.overhead) || 0) / 100);
    const cost = U.round2(direct + overhead);
    const profit = U.round2(cost * (Number(r.profit) || 0) / 100);
    const beforeVat = U.round2(cost + profit);
    const vat = U.round2(beforeVat * (Number(r.vat) || 0) / 100);
    const total = U.round2(beforeVat + vat);
    return { direct, overhead, cost, profit, beforeVat, vat, total, perM2: p.area ? U.round2(total / p.area) : 0 };
  }

  const NAV = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: '◈', title: 'لوحة التحكم' },
    { id: 'editor', label: 'مقايسة جديدة', icon: '＋', title: 'مقايسة جديدة' },
    { id: 'projects', label: 'المشروعات', icon: '☰', title: 'المشروعات والمقايسات' },
    { id: 'library', label: 'بنود الأسعار', icon: '▦', title: 'مكتبة البنود والأسعار' },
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
    $('#viewSub').textContent = S().company + ' · ' + projects().length + ' مشروع';
    U.$$('[data-go]').forEach((b) => b.classList.toggle('active', b.dataset.go === view));
    render(); window.scrollTo({ top: 0 });
  }
  function render() {
    const el = $('#view');
    if (view === 'dashboard') el.innerHTML = viewDash();
    else if (view === 'editor') el.innerHTML = viewEditor();
    else if (view === 'projects') el.innerHTML = viewProjects();
    else if (view === 'library') el.innerHTML = viewLibrary();
    else if (view === 'settings') el.innerHTML = viewSettings();
    afterRender();
  }

  function viewDash() {
    const totals = U.sum(projects(), (p) => calc(p).total);
    const t = U.todayISO();
    return '<div class="grid g4 mb">' +
      '<div class="stat accent"><div class="k">قيمة المقايسات</div><div class="v">' + U.money(totals, cur()) + '</div><div class="d">' + projects().length + ' مشروع</div></div>' +
      '<div class="stat"><div class="k">إجمالي التكلفة</div><div class="v">' + U.money(U.sum(projects(), (p) => calc(p).cost), cur()) + '</div><div class="d">مباشر + مصاريف</div></div>' +
      '<div class="stat"><div class="k">الأرباح المتوقعة</div><div class="v">' + U.money(U.sum(projects(), (p) => calc(p).profit), cur()) + '</div><div class="d">قبل الضريبة</div></div>' +
      '<div class="stat"><div class="k">بنود في المكتبة</div><div class="v">' + lib().length + '</div><div class="d">سعر وحدة جاهز</div></div>' +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>أحدث المشروعات</h3><button class="btn sm primary" data-act="new-proj">+ مقايسة</button></div>' +
        '<div class="list">' + U.sortBy(projects(), 'date', 'desc').slice(0, 5).map((p) => {
          const c = calc(p);
          return '<div class="list-item"><div class="avatar">' + esc(U.initials(p.name)) + '</div>' +
            '<div style="flex:1;min-width:0"><div class="bold">' + esc(p.name) + '</div>' +
            '<div class="small muted">' + esc(p.client) + ' · ' + p.area + ' م² · ' + U.money(c.perM2, cur()) + '/م²</div></div>' +
            '<div class="bold nowrap">' + U.money(c.total, cur()) + '</div>' +
            '<button class="btn sm ghost" data-act="open" data-id="' + p.id + '">فتح</button></div>';
        }).join('') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>مقارنة سريعة</h3></div>' +
        '<div class="table-wrap"><table class="compact"><thead><tr><th>المشروع</th><th>التكلفة</th><th>السعر</th><th>هامش</th></tr></thead><tbody>' +
        projects().map((p) => { const c = calc(p);
          return '<tr><td class="small">' + esc(p.name) + '</td><td class="nowrap">' + U.money(c.cost, cur()) + '</td>' +
            '<td class="nowrap">' + U.money(c.total, cur()) + '</td><td>' + Math.round((c.profit / Math.max(1, c.cost)) * 100) + '%</td></tr>';
        }).join('') + '</tbody></table></div></div></div>';
  }

  function blank() {
    return { id: null, name: '', client: '', area: 0, date: U.todayISO(), notes: '',
      items: [{ name: '', unit: 'م²', qty: 1, price: 0, cat: 'عام' }], rates: Object.assign({}, S().rates) };
  }

  function viewEditor() {
    if (!ed) ed = blank();
    const c = calc(ed);
    const cats = {};
    (ed.items || []).forEach((it) => { (cats[it.cat || 'عام'] = cats[it.cat || 'عام'] || []).push(it); });
    let idx = 0;
    const rows = Object.keys(cats).map((cat) => {
      const head = '<tr class="cat-row"><td colspan="6">' + esc(cat) + '</td></tr>';
      const body = cats[cat].map((it) => {
        const i = ed.items.indexOf(it);
        return '<tr><td><input type="text" data-f="name" data-i="' + i + '" value="' + esc(it.name) + '" placeholder="اسم البند"></td>' +
          '<td><input type="text" data-f="unit" data-i="' + i + '" value="' + esc(it.unit) + '" style="width:70px"></td>' +
          '<td><input type="number" min="0" data-f="qty" data-i="' + i + '" value="' + it.qty + '"></td>' +
          '<td><input type="number" min="0" data-f="price" data-i="' + i + '" value="' + it.price + '"></td>' +
          '<td class="nowrap bold" data-line="' + i + '">' + U.money((it.qty || 0) * (it.price || 0), cur()) + '</td>' +
          '<td><button class="btn sm danger" data-act="del-item" data-i="' + i + '">×</button></td></tr>';
      }).join('');
      return head + body;
    }).join('');

    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card mb"><div class="card-h"><h3>' + (ed.id ? 'تعديل مقايسة' : 'مقايسة جديدة') + '</h3>' +
        (ed.id ? '<span class="badge acc">' + esc(ed.name) + '</span>' : '') + '</div>' +
        '<div class="form-grid">' +
          '<div class="field full"><label>اسم المشروع</label><input id="p-name" value="' + esc(ed.name) + '" placeholder="تشطيب شقة 120م"></div>' +
          '<div class="field"><label>العميل</label><input id="p-client" value="' + esc(ed.client) + '"></div>' +
          '<div class="field"><label>المساحة (م²)</label><input id="p-area" type="number" min="0" value="' + ed.area + '"></div>' +
        '</div>' +
        '<div class="divider"></div>' +
        '<div class="card-h"><h3>البنود</h3><div class="row"><button class="btn sm ghost" data-act="add-lib">من المكتبة</button>' +
        '<button class="btn sm ghost" data-act="add-item">+ بند</button></div></div>' +
        '<div class="table-wrap"><table class="boq-table"><thead><tr><th>البند</th><th>الوحدة</th><th style="width:90px">الكمية</th><th style="width:110px">سعر الوحدة</th><th>الإجمالي</th><th></th></tr></thead><tbody>' +
        rows + '</tbody></table></div></div>' +
      '<div class="col">' +
        '<div class="card"><div class="card-h"><h3>الحساب</h3></div>' +
          '<div class="rate-grid">' +
            '<div class="field"><label>مصاريف إدارية %</label><input id="r-over" type="number" min="0" value="' + (ed.rates.overhead || 0) + '"></div>' +
            '<div class="field"><label>هامش ربح %</label><input id="r-profit" type="number" min="0" value="' + (ed.rates.profit || 0) + '"></div>' +
            '<div class="field"><label>ضريبة %</label><input id="r-vat" type="number" min="0" value="' + (ed.rates.vat || 0) + '"></div>' +
            '<div class="field"><label>المساحة م²</label><input id="r-area" type="number" min="0" value="' + ed.area + '"></div>' +
          '</div>' +
          '<div class="divider"></div>' +
          '<div class="sum-line"><span>تكلفة البنود المباشرة</span><b>' + U.money(c.direct, cur()) + '</b></div>' +
          '<div class="sum-line"><span>مصاريف إدارية</span><b>' + U.money(c.overhead, cur()) + '</b></div>' +
          '<div class="sum-line"><span>إجمالي التكلفة</span><b>' + U.money(c.cost, cur()) + '</b></div>' +
          '<div class="sum-line"><span>هامش الربح</span><b>' + U.money(c.profit, cur()) + '</b></div>' +
          '<div class="sum-line"><span>ضريبة القيمة المضافة</span><b>' + U.money(c.vat, cur()) + '</b></div>' +
          '<div class="sum-line total"><span>الإجمالي <small>' + (ed.area ? U.money(c.perM2, cur()) + ' / م²' : '') + '</small></span><span>' + U.money(c.total, cur()) + '</span></div>' +
          '<div class="row mt"><button class="btn primary" data-act="save-proj">حفظ المقايسة</button>' +
          (ed.id ? '<button class="btn ghost" data-act="print" data-id="' + ed.id + '">طباعة</button>' : '') + '</div>' +
        '</div>' +
        '<div class="card"><div class="card-h"><h3>ملاحظات</h3></div><textarea id="p-notes" placeholder="شروط الدفع، مدة التنفيذ...">' + esc(ed.notes) + '</textarea></div>' +
      '</div></div>';
  }

  function collect() {
    if (!ed) return;
    const g = (s) => { const e = $(s); return e ? e.value : ''; };
    ed.name = g('#p-name'); ed.client = g('#p-client');
    ed.area = Number(g('#p-area')) || 0; ed.notes = g('#p-notes');
    ed.rates = { overhead: Number(g('#r-over')) || 0, profit: Number(g('#r-profit')) || 0, vat: Number(g('#r-vat')) || 0 };
    if (g('#r-area')) ed.area = Number(g('#r-area')) || ed.area;
    U.$$('[data-f]').forEach((inp) => {
      const i = Number(inp.dataset.i), f = inp.dataset.f;
      if (!ed.items[i]) return;
      ed.items[i][f] = (f === 'name' || f === 'unit') ? inp.value : (Number(inp.value) || 0);
    });
    return ed;
  }
  function saveProj() {
    collect();
    if (!ed.name.trim()) { U.toast('اكتب اسم المشروع', 'warn'); return; }
    ed.items = ed.items.filter((i) => i.name.trim() || i.price > 0);
    const data = db.get();
    if (ed.id) Object.assign(data.projects.find((p) => p.id === ed.id), ed);
    else data.projects.unshift(Object.assign({}, ed, { id: U.uid('pj'), createdAt: new Date().toISOString() }));
    db.save(); ed = null; U.toast('تم حفظ المقايسة', 'good'); go('projects');
  }

  function viewProjects() {
    return '<div class="toolbar"><div class="spacer"></div><button class="btn sm ghost" data-act="export">CSV</button>' +
      '<button class="btn sm primary" data-act="new-proj">+ مقايسة</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr><th>المشروع</th><th>العميل</th><th>المساحة</th><th>التكلفة</th><th>الإجمالي</th><th>سعر م²</th><th></th></tr></thead><tbody>' +
      projects().map((p) => { const c = calc(p);
        return '<tr><td class="bold">' + esc(p.name) + '<div class="tiny muted">' + U.fmtDate(p.date) + '</div></td>' +
          '<td>' + esc(p.client) + '</td><td>' + p.area + ' م²</td>' +
          '<td class="nowrap">' + U.money(c.cost, cur()) + '</td><td class="nowrap bold">' + U.money(c.total, cur()) + '</td>' +
          '<td class="nowrap">' + U.money(c.perM2, cur()) + '</td>' +
          '<td><div class="t-actions"><button class="btn sm ghost" data-act="open" data-id="' + p.id + '">فتح</button>' +
          '<button class="btn sm ghost" data-act="print" data-id="' + p.id + '">طباعة</button>' +
          '<button class="btn sm ghost" data-act="dup" data-id="' + p.id + '">نسخ</button>' +
          '<button class="btn sm danger" data-act="del" data-id="' + p.id + '">حذف</button></div></td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }

  function viewLibrary() {
    return '<div class="toolbar"><div class="spacer"></div><button class="btn sm primary" data-act="add-lib-item">+ بند</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr><th>البند</th><th>التصنيف</th><th>الوحدة</th><th>سعر الوحدة</th><th></th></tr></thead><tbody>' +
      lib().map((l) => '<tr><td class="bold">' + esc(l.name) + '</td><td>' + esc(l.cat) + '</td><td>' + esc(l.unit) + '</td>' +
        '<td class="nowrap">' + U.money(l.price, cur()) + '</td>' +
        '<td><div class="t-actions"><button class="btn sm ghost" data-act="edit-lib" data-id="' + l.id + '">تعديل</button>' +
        '<button class="btn sm danger" data-act="del-lib" data-id="' + l.id + '">حذف</button></div></td></tr>').join('') +
      '</tbody></table></div></div>';
  }
  function libForm(id) {
    const l = id ? lib().find((x) => x.id === id) : { name: '', unit: 'م²', price: 0, cat: '' };
    const m = U.modal('<div class="form-grid"><div class="field full"><label>اسم البند</label><input id="l-name" value="' + esc(l.name) + '"></div>' +
      '<div class="field"><label>التصنيف</label><input id="l-cat" value="' + esc(l.cat) + '"></div>' +
      '<div class="field"><label>الوحدة</label><input id="l-unit" value="' + esc(l.unit) + '"></div>' +
      '<div class="field"><label>سعر الوحدة</label><input id="l-price" type="number" min="0" value="' + l.price + '"></div></div>',
      { title: id ? 'تعديل بند' : 'بند جديد', footer: '<button class="btn primary" data-save>حفظ</button><button class="btn ghost" data-close>إلغاء</button>' });
    m.el.querySelector('[data-save]').addEventListener('click', () => {
      const name = m.el.querySelector('#l-name').value.trim();
      if (!name) { U.toast('اكتب اسم البند', 'warn'); return; }
      const obj = { name, cat: m.el.querySelector('#l-cat').value.trim() || 'عام', unit: m.el.querySelector('#l-unit').value.trim() || 'م²', price: Number(m.el.querySelector('#l-price').value) || 0 };
      const data = db.get();
      if (id) Object.assign(data.library.find((x) => x.id === id), obj);
      else data.library.push(Object.assign({ id: U.uid('li') }, obj));
      db.save(); m.close(); render(); U.toast('تم الحفظ', 'good');
    });
  }

  function printProj(p) {
    const c = calc(p);
    const cats = {};
    (p.items || []).forEach((i) => { (cats[i.cat || 'عام'] = cats[i.cat || 'عام'] || []).push(i); });
    const rows = Object.keys(cats).map((cat) => '<tr><td colspan="5" style="background:#f1f5f9;font-weight:700">' + esc(cat) + '</td></tr>' +
      cats[cat].map((i, n) => '<tr><td>' + (n + 1) + '</td><td>' + esc(i.name) + '</td><td>' + esc(i.unit) + '</td><td>' + i.qty + '</td>' +
        '<td>' + U.money(i.price, '') + '</td><td>' + U.money(i.qty * i.price, cur()) + '</td></tr>').join('')).join('');
    const html = '<div class="sheet"><div style="display:flex;justify-content:space-between;border-bottom:3px solid #111;padding-bottom:10px">' +
      '<div><h2 style="margin:0">' + esc(S().company) + '</h2><div style="font-size:12px;color:#555">' + esc(S().phone) + '</div></div>' +
      '<div style="text-align:left"><div style="font-weight:800;font-size:17px">مقايسة أعمال</div><div style="font-size:12px">' + U.fmtDate(p.date) + '</div></div></div>' +
      '<div style="margin:12px 0;font-size:13px"><b>' + esc(p.name) + '</b><br>العميل: ' + esc(p.client) + (p.area ? ' · المساحة: ' + p.area + ' م²' : '') + '</div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>' +
      ['م', 'البند', 'الوحدة', 'الكمية', 'سعر الوحدة', 'الإجمالي'].map((h) => '<th style="border:1px solid #bbb;padding:7px;background:#111827;color:#fff;text-align:right">' + h + '</th>').join('') +
      '</tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div style="margin-top:12px;font-size:13px;width:60%;margin-inline-start:auto">' +
      '<div style="display:flex;justify-content:space-between;padding:3px 0"><span>البنود المباشرة</span><b>' + U.money(c.direct, cur()) + '</b></div>' +
      '<div style="display:flex;justify-content:space-between;padding:3px 0"><span>مصاريف إدارية</span><b>' + U.money(c.overhead, cur()) + '</b></div>' +
      '<div style="display:flex;justify-content:space-between;padding:3px 0"><span>هامش ربح</span><b>' + U.money(c.profit, cur()) + '</b></div>' +
      '<div style="display:flex;justify-content:space-between;padding:3px 0"><span>ضريبة</span><b>' + U.money(c.vat, cur()) + '</b></div>' +
      '<div style="display:flex;justify-content:space-between;padding:8px 0;font-size:16px;border-top:2px solid #111"><b>الإجمالي</b><b>' + U.money(c.total, cur()) + '</b></div>' +
      '</div>' +
      (p.notes ? '<div style="margin-top:14px;font-size:12px"><b>ملاحظات:</b> ' + esc(p.notes) + '</div>' : '') +
      '<div style="display:flex;justify-content:space-between;margin-top:28px;font-size:12px"><div>توقيع المقاول: ______________</div><div>توقيع العميل: ______________</div></div></div>';
    U.printSection(html, { title: 'مقايسة ' + p.name });
  }

  function viewSettings() {
    const st = S();
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>بيانات المكتب</h3></div><div class="col">' +
        '<div class="field"><label>الاسم</label><input id="s-company" value="' + esc(st.company) + '"></div>' +
        '<div class="form-grid"><div class="field"><label>الهاتف</label><input id="s-phone" value="' + esc(st.phone) + '"></div>' +
        '<div class="field"><label>العملة</label><input id="s-currency" value="' + esc(st.currency) + '"></div></div>' +
        '<div class="rate-grid"><div class="field"><label>مصاريف إدارية %</label><input id="s-over" type="number" value="' + (st.rates.overhead || 0) + '"></div>' +
        '<div class="field"><label>هامش ربح %</label><input id="s-profit" type="number" value="' + (st.rates.profit || 0) + '"></div>' +
        '<div class="field"><label>ضريبة %</label><input id="s-vat" type="number" value="' + (st.rates.vat || 0) + '"></div></div>' +
        '<button class="btn primary" data-act="save-settings">حفظ</button></div></div>' +
      '<div class="card"><div class="card-h"><h3>البيانات</h3></div>' +
        '<div class="row"><button class="btn ghost" data-act="backup">نسخة احتياطية</button>' +
        '<label class="btn ghost" style="cursor:pointer">استعادة<input type="file" id="restore" accept="application/json" hidden></label></div>' +
        '<div class="divider"></div><button class="btn danger" data-act="reset">إعادة بيانات العرض</button>' +
        '<div class="small muted mt-s">كل الحسابات محلية ولا تُرسل لأي جهة.</div></div></div>';
  }

  function afterRender() {
    if (view === 'editor') {
      U.$$('[data-f]').forEach((inp) => inp.addEventListener('input', () => { collect(); refreshLines(); }));
      ['#r-over', '#r-profit', '#r-vat', '#r-area', '#p-area'].forEach((sel) => {
        const e = $(sel); if (e) e.addEventListener('input', () => { collect(); refreshTotals(); });
      });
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
  function refreshLines() {
    (ed.items || []).forEach((it, i) => {
      const cell = $('[data-line="' + i + '"]');
      if (cell) cell.textContent = U.money((it.qty || 0) * (it.price || 0), cur());
    });
    refreshTotals();
  }
  function refreshTotals() {
    const c = calc(ed);
    const box = $('.sum-line.total');
    if (box) box.querySelector('span:last-child').textContent = U.money(c.total, cur());
    const lines = U.$$('.sum-line b');
    if (lines.length >= 5) {
      lines[0].textContent = U.money(c.direct, cur());
      lines[1].textContent = U.money(c.overhead, cur());
      lines[2].textContent = U.money(c.cost, cur());
      lines[3].textContent = U.money(c.profit, cur());
      lines[4].textContent = U.money(c.vat, cur());
    }
  }

  document.addEventListener('click', async (e) => {
    const goBtn = e.target.closest('[data-go]');
    if (goBtn) { go(goBtn.dataset.go); return; }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act, id = btn.dataset.id;
    if (act === 'new-proj') { ed = blank(); go('editor'); return; }
    if (act === 'open') { ed = JSON.parse(JSON.stringify(projects().find((p) => p.id === id))); go('editor'); return; }
    if (act === 'add-item') { collect(); ed.items.push({ name: '', unit: 'م²', qty: 1, price: 0, cat: ed.items.length ? ed.items[ed.items.length - 1].cat : 'عام' }); render(); return; }
    if (act === 'del-item') { collect(); ed.items.splice(Number(btn.dataset.i), 1); if (!ed.items.length) ed.items.push({ name: '', unit: 'م²', qty: 1, price: 0, cat: 'عام' }); render(); return; }
    if (act === 'add-lib') {
      const m = U.modal('<div class="list">' + lib().map((l) => '<div class="list-item" data-pick="' + l.id + '" style="cursor:pointer">' +
        '<div style="flex:1"><div class="bold">' + esc(l.name) + '</div><div class="small muted">' + esc(l.cat) + ' · ' + esc(l.unit) + '</div></div>' +
        '<b>' + U.money(l.price, cur()) + '</b></div>').join('') + '</div>', { title: 'أضف بندًا من المكتبة' });
      m.el.querySelectorAll('[data-pick]').forEach((row) => row.addEventListener('click', () => {
        const l = lib().find((x) => x.id === row.dataset.pick);
        collect(); ed.items.push({ name: l.name, unit: l.unit, qty: 1, price: l.price, cat: l.cat });
        m.close(); render(); U.toast('تمت الإضافة', 'good');
      }));
      return;
    }
    if (act === 'save-proj') { saveProj(); return; }
    if (act === 'print') { printProj(projects().find((p) => p.id === id)); return; }
    if (act === 'dup') {
      const p = JSON.parse(JSON.stringify(projects().find((x) => x.id === id)));
      p.id = U.uid('pj'); p.name = p.name + ' (نسخة)'; p.createdAt = new Date().toISOString();
      db.get().projects.unshift(p); db.save(); render(); U.toast('تم النسخ', 'good'); return;
    }
    if (act === 'del') {
      if (!(await U.confirm('حذف المقايسة؟', { ok: 'حذف' }))) return;
      db.get().projects = projects().filter((p) => p.id !== id); db.save(); render(); return;
    }
    if (act === 'add-lib-item') { libForm(null); return; }
    if (act === 'edit-lib') { libForm(id); return; }
    if (act === 'del-lib') {
      if (!(await U.confirm('حذف البند من المكتبة؟', { ok: 'حذف' }))) return;
      db.get().library = lib().filter((l) => l.id !== id); db.save(); render(); return;
    }
    if (act === 'export') {
      const rows = [['المشروع', 'العميل', 'المساحة', 'التكلفة', 'الربح', 'الضريبة', 'الإجمالي', 'سعر م²']];
      projects().forEach((p) => { const c = calc(p); rows.push([p.name, p.client, p.area, c.cost, c.profit, c.vat, c.total, c.perM2]); });
      U.csv(rows, 'projects.csv'); return;
    }
    if (act === 'save-settings') {
      const st = S();
      st.company = $('#s-company').value.trim() || st.company; st.phone = $('#s-phone').value.trim();
      st.currency = $('#s-currency').value.trim() || 'ج.م';
      st.rates = { overhead: Number($('#s-over').value) || 0, profit: Number($('#s-profit').value) || 0, vat: Number($('#s-vat').value) || 0 };
      db.save(); U.toast('تم الحفظ', 'good'); go('dashboard'); return;
    }
    if (act === 'backup') { U.download('cost-backup-' + U.todayISO() + '.json', db.exportJSON(), 'application/json'); return; }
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
