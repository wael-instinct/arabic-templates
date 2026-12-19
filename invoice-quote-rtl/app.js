/* ==========================================================================
   فاتورة — فواتير وعروض سعر عربية RTL (بدون سيرفر)
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const U = IB, { $, esc } = U;
  const KEY = 'invoice-quote-rtl';

  const DOC_STATUS = {
    draft: { label: 'مسودة', cls: 'muted' },
    sent: { label: 'مرسلة', cls: 'info' },
    partial: { label: 'مدفوعة جزئيًا', cls: 'warn' },
    paid: { label: 'مدفوعة', cls: 'good' },
    cancelled: { label: 'ملغاة', cls: 'bad' }
  };
  const PAY_METHODS = ['كاش', 'فودافون كاش', 'إنستاباي', 'تحويل بنكي', 'شيك', 'أخرى'];

  function seed() {
    const today = U.todayISO();
    return {
      settings: {
        company: 'شركة النور للتصميم', logo: '', phone: '01000000000', email: 'info@example.com',
        address: '١٢ شارع الجيزة، المهندسين، الجيزة', taxId: '123-456-789',
        currency: CFG.currency || 'ج.م', taxRate: 14, invPrefix: 'INV', qtnPrefix: 'QTN',
        terms: 'الدفع خلال 14 يومًا من تاريخ الفاتورة. الأسعار لا تشمل التركيب إلا إذا ذُكر.',
        payInfo: 'فودافون كاش: 01000000000 — إنستاباي: info@example.com',
        invNum: 3, qtnNum: 2
      },
      clients: [
        { id: 'cl-1', name: 'مؤسسة الأفق للتجارة', phone: '01122334455', email: 'afaq@example.com', address: 'مدينة نصر، القاهرة', taxId: '200-111-333' },
        { id: 'cl-2', name: 'مطعم بيت الكشري', phone: '01099887766', email: '', address: 'الدقي، الجيزة', taxId: '' },
        { id: 'cl-3', name: 'م. هالة سمير', phone: '01277665544', email: 'hala@example.com', address: 'الشيخ زايد، الجيزة', taxId: '' }
      ],
      docs: [
        {
          id: 'doc-1', type: 'invoice', number: 'INV-2026-0001', date: U.addDays(today, -22), dueDate: U.addDays(today, -8),
          clientId: 'cl-1', status: 'paid', taxRate: 14, discount: 0,
          items: [
            { desc: 'تصميم هوية بصرية كاملة', qty: 1, price: 12000, disc: 0 },
            { desc: 'طباعة كروت شخصية (1000 كارت)', qty: 2, price: 900, disc: 10 }
          ],
          payments: [{ id: 'p1', date: U.addDays(today, -18), amount: 15728, method: 'تحويل بنكي', note: '' }],
          notes: 'شكرًا لتعاملكم معنا.', createdAt: today
        },
        {
          id: 'doc-2', type: 'invoice', number: 'INV-2026-0002', date: U.addDays(today, -9), dueDate: U.addDays(today, 5),
          clientId: 'cl-2', status: 'partial', taxRate: 14, discount: 0,
          items: [
            { desc: 'تصميم منيو احترافي', qty: 1, price: 4500, disc: 0 },
            { desc: 'لوحة إعلانية خارجية', qty: 1, price: 3200, disc: 0 }
          ],
          payments: [{ id: 'p2', date: U.addDays(today, -5), amount: 4000, method: 'فودافون كاش', note: 'دفعة مقدمة' }],
          notes: '', createdAt: today
        },
        {
          id: 'doc-3', type: 'invoice', number: 'INV-2026-0003', date: U.addDays(today, -2), dueDate: U.addDays(today, 12),
          clientId: 'cl-3', status: 'sent', taxRate: 14, discount: 200,
          items: [{ desc: 'تصميم صفحة هبوط', qty: 1, price: 6000, disc: 0 }],
          payments: [], notes: 'التسليم خلال 7 أيام عمل.', createdAt: today
        },
        {
          id: 'doc-4', type: 'quote', number: 'QTN-2026-0001', date: U.addDays(today, -3), dueDate: U.addDays(today, 11),
          clientId: 'cl-1', status: 'sent', taxRate: 14, discount: 0,
          items: [
            { desc: 'حملة سوشيال ميديا (شهر)', qty: 1, price: 8000, disc: 0 },
            { desc: 'تصوير منتجات (20 صورة)', qty: 1, price: 3500, disc: 5 }
          ],
          payments: [], notes: 'العرض ساري 14 يومًا.', createdAt: today
        },
        {
          id: 'doc-5', type: 'quote', number: 'QTN-2026-0002', date: U.addDays(today, -1), dueDate: U.addDays(today, 13),
          clientId: 'cl-2', status: 'draft', taxRate: 14, discount: 0,
          items: [{ desc: 'تغليف وتصميم علب', qty: 500, price: 12, disc: 0 }],
          payments: [], notes: '', createdAt: today
        }
      ]
    };
  }

  const db = U.Store(KEY, seed());
  const S = () => db.get().settings;
  const docs = () => db.get().docs;
  const clients = () => db.get().clients;
  const cur = () => S().currency || 'ج.م';

  /* ---------------- حسابات ---------------- */
  function totals(doc) {
    const sub = U.round2(U.sum(doc.items || [], (it) => (Number(it.qty) || 0) * (Number(it.price) || 0) * (1 - (Number(it.disc) || 0) / 100)));
    const disc = U.round2(Number(doc.discount) || 0);
    const base = Math.max(0, sub - disc);
    const tax = U.round2(base * (Number(doc.taxRate) || 0) / 100);
    const total = U.round2(base + tax);
    const paid = U.round2(U.sum(doc.payments || [], 'amount'));
    return { sub, disc, tax, total, paid, due: U.round2(total - paid) };
  }
  function statusOf(doc) {
    if (doc.status === 'cancelled') return 'cancelled';
    const t = totals(doc);
    if (t.paid >= t.total - 0.01 && t.total > 0) return 'paid';
    if (t.paid > 0) return 'partial';
    return doc.status === 'draft' ? 'draft' : 'sent';
  }
  function clientById(id) { return clients().find((c) => c.id === id) || { name: 'عميل نقدي', phone: '', address: '', taxId: '' }; }
  function nextNumber(type) {
    const st = S(), y = new Date().getFullYear();
    if (type === 'quote') { st.qtnNum = (st.qtnNum || 0) + 1; return st.qtnPrefix + '-' + y + '-' + String(st.qtnNum).padStart(4, '0'); }
    st.invNum = (st.invNum || 0) + 1; return st.invPrefix + '-' + y + '-' + String(st.invNum).padStart(4, '0');
  }

  /* ---------------- تنقل ---------------- */
  const NAV = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: '◈', title: 'لوحة التحكم' },
    { id: 'editor', label: 'مستند جديد', icon: '＋', title: 'مستند جديد' },
    { id: 'docs', label: 'المستندات', icon: '☰', title: 'الفواتير وعروض السعر' },
    { id: 'clients', label: 'العملاء', icon: '☺', title: 'العملاء' },
    { id: 'settings', label: 'الإعدادات', icon: '⚙', title: 'الإعدادات' }
  ];
  let view = 'dashboard';
  let ed = null;

  function buildNav() {
    $('#nav').innerHTML = NAV.map((n) => '<button class="nav-item" data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
    $('#bottomnav').innerHTML = NAV.map((n) => '<button data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
  }
  function markNav() { U.$$('[data-go]').forEach((b) => b.classList.toggle('active', b.dataset.go === view)); }
  function go(v) {
    view = v;
    const item = NAV.find((n) => n.id === v) || NAV[0];
    $('#viewTitle').textContent = item.title;
    $('#viewSub').textContent = S().company + ' · ' + U.fmtDateLong(U.todayISO());
    markNav(); render(); window.scrollTo({ top: 0 });
  }
  function render() {
    const el = $('#view');
    if (view === 'dashboard') el.innerHTML = viewDash();
    else if (view === 'editor') el.innerHTML = viewEditor();
    else if (view === 'docs') el.innerHTML = viewDocs();
    else if (view === 'clients') el.innerHTML = viewClients();
    else if (view === 'settings') el.innerHTML = viewSettings();
    afterRender();
  }

  /* ---------------- لوحة التحكم ---------------- */
  function viewDash() {
    const today = U.todayISO(), mk = U.monthKey(today);
    const inv = docs().filter((d) => d.type === 'invoice' && d.status !== 'cancelled');
    const monthInv = inv.filter((d) => U.monthKey(d.date) === mk);
    const collected = U.sum(monthInv, (d) => totals(d).paid);
    const invoiced = U.sum(monthInv, (d) => totals(d).total);
    const outstanding = U.sum(inv.filter((d) => statusOf(d) !== 'paid'), (d) => totals(d).due);
    const quotes = docs().filter((d) => d.type === 'quote' && statusOf(d) !== 'paid');
    const recent = U.sortBy(docs(), (d) => d.date + d.number, 'desc').slice(0, 6);

    return '<div class="grid g4 mb">' +
      '<div class="stat accent"><div class="k">فواتير هذا الشهر</div><div class="v">' + U.money(invoiced, cur()) + '</div><div class="d">' + monthInv.length + ' فاتورة</div></div>' +
      '<div class="stat"><div class="k">محصّل هذا الشهر</div><div class="v">' + U.money(collected, cur()) + '</div><div class="d">' + (invoiced ? Math.round((collected / invoiced) * 100) : 0) + '% من الفواتير</div></div>' +
      '<div class="stat"><div class="k">مستحق على العملاء</div><div class="v">' + U.money(outstanding, cur()) + '</div><div class="d">' + inv.filter((d) => statusOf(d) !== 'paid').length + ' فاتورة غير مكتملة</div></div>' +
      '<div class="stat"><div class="k">عروض سعر مفتوحة</div><div class="v">' + quotes.length + '</div><div class="d">' + U.money(U.sum(quotes, (d) => totals(d).total), cur()) + '</div></div>' +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>أحدث المستندات</h3><button class="btn sm primary" data-act="new-inv">فاتورة جديدة</button></div>' +
        '<div class="table-wrap"><table class="compact"><thead><tr><th>الرقم</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th><th></th></tr></thead><tbody>' +
        recent.map((d) => '<tr><td class="num nowrap">' + esc(d.number) + '<div class="tiny muted">' + U.fmtDate(d.date) + '</div></td>' +
          '<td>' + esc(clientById(d.clientId).name) + '<div class="tiny muted">' + (d.type === 'invoice' ? 'فاتورة' : 'عرض سعر') + '</div></td>' +
          '<td class="nowrap">' + U.money(totals(d).total, cur()) + '</td>' +
          '<td><span class="badge ' + DOC_STATUS[statusOf(d)].cls + '">' + DOC_STATUS[statusOf(d)].label + '</span></td>' +
          '<td><button class="btn sm ghost" data-act="open" data-id="' + d.id + '">فتح</button></td></tr>').join('') +
        '</tbody></table></div></div>' +
      '<div class="card"><div class="card-h"><h3>ملخص سريع</h3></div>' +
        '<div class="kv"><span class="k">عدد العملاء</span><span class="v">' + clients().length + '</span></div>' +
        '<div class="kv"><span class="k">إجمالي الفواتير</span><span class="v">' + inv.length + '</span></div>' +
        '<div class="kv"><span class="k">إجمالي التحصيل</span><span class="v">' + U.money(U.sum(inv, (d) => totals(d).paid), cur()) + '</span></div>' +
        '<div class="kv"><span class="k">متأخر عن الاستحقاق</span><span class="v">' + inv.filter((d) => statusOf(d) !== 'paid' && d.dueDate && d.dueDate < today).length + '</span></div>' +
        '<div class="divider"></div>' +
        '<div class="row"><button class="btn ghost" data-act="new-quote">عرض سعر جديد</button><button class="btn ghost" data-go="docs">كل المستندات</button></div>' +
      '</div></div>';
  }

  /* ---------------- المحرر ---------------- */
  function blankDoc(type) {
    return {
      id: null, type: type || 'invoice', number: '', date: U.todayISO(), dueDate: U.addDays(U.todayISO(), 14),
      clientId: (clients()[0] || {}).id || null, status: 'draft', taxRate: S().taxRate, discount: 0,
      items: [{ desc: '', qty: 1, price: 0, disc: 0 }], payments: [], notes: ''
    };
  }
  function viewEditor() {
    if (!ed) ed = blankDoc('invoice');
    const st = S();
    const isQuote = ed.type === 'quote';
    return '<div class="card mb"><div class="row between">' +
      '<div class="type-switch"><button data-type="invoice" class="' + (!isQuote ? 'active' : '') + '">فاتورة</button>' +
      '<button data-type="quote" class="' + (isQuote ? 'active' : '') + '">عرض سعر</button></div>' +
      '<div class="row">' + (ed.id ? '<span class="badge info">تعديل ' + esc(ed.number) + '</span>' : '<span class="badge muted">مستند جديد</span>') +
      '<button class="btn ghost sm" data-act="editor-clear">تفريغ</button></div></div>' +
      '<div class="form-grid mt">' +
        '<div class="field"><label>العميل</label><div class="row nowrap"><select id="d-client" style="flex:1">' +
          clients().map((c) => '<option value="' + c.id + '"' + (c.id === ed.clientId ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') +
        '</select><button class="btn sm ghost" data-act="quick-client">+ عميل</button></div></div>' +
        '<div class="field"><label>الرقم</label><input id="d-number" value="' + esc(ed.number || (isQuote ? 'سيُولَّد تلقائيًا (عرض)' : 'سيُولَّد تلقائيًا')) + '" disabled></div>' +
        '<div class="field"><label>التاريخ</label><input type="date" id="d-date" value="' + ed.date + '"></div>' +
        '<div class="field"><label>' + (isQuote ? 'صالح حتى' : 'تاريخ الاستحقاق') + '</label><input type="date" id="d-due" value="' + (ed.dueDate || '') + '"></div>' +
      '</div></div>' +
      '<div class="card mb"><div class="card-h"><h3>البنود</h3><button class="btn sm ghost" data-act="add-item">+ بند</button></div>' +
        '<div class="table-wrap"><table class="items-table"><thead><tr>' +
          '<th>الوصف</th><th class="num-col">الكمية</th><th class="price-col">السعر</th><th class="disc-col">خصم %</th><th>الإجمالي</th><th class="del-col"></th>' +
        '</tr></thead><tbody id="items">' + (ed.items || []).map((it, i) => itemRow(it, i)).join('') + '</tbody></table></div>' +
      '</div>' +
      '<div class="grid g2" style="align-items:start">' +
        '<div class="card"><div class="card-h"><h3>ملاحظات وشروط</h3></div>' +
          '<div class="field"><label>ملاحظات تظهر في المستند</label><textarea id="d-notes">' + esc(ed.notes || '') + '</textarea></div>' +
          '<div class="field mt"><label>الشروط (من الإعدادات)</label><textarea id="d-terms">' + esc(st.terms || '') + '</textarea></div>' +
        '</div>' +
        '<div class="total-box"><div class="kv"><span class="k">الإجمالي قبل الخصم</span><span class="v" id="t-sub">0</span></div>' +
          '<div class="kv"><span class="k">خصم إضافي</span><span class="v"><input id="d-discount" type="number" min="0" step="10" value="' + (ed.discount || 0) + '" style="width:120px;text-align:center"></span></div>' +
          '<div class="kv"><span class="k">الضريبة <input id="d-tax" type="number" min="0" max="100" step="1" value="' + (ed.taxRate || 0) + '" style="width:62px;text-align:center"> %</span><span class="v" id="t-tax">0</span></div>' +
          '<div class="kv"><span class="k">الإجمالي</span><span class="v grand" id="t-total">0</span></div>' +
          '<div class="small muted mt-s" id="t-words"></div>' +
          '<div class="row mt"><button class="btn primary" data-act="save-doc">حفظ المستند</button>' +
          (ed.id ? '<button class="btn ghost" data-act="print" data-id="' + ed.id + '">طباعة</button>' : '') + '</div>' +
        '</div>' +
      '</div>';
  }
  function itemRow(it, i) {
    const line = U.round2((Number(it.qty) || 0) * (Number(it.price) || 0) * (1 - (Number(it.disc) || 0) / 100));
    return '<tr data-row="' + i + '">' +
      '<td><input type="text" data-f="desc" data-i="' + i + '" value="' + esc(it.desc) + '" placeholder="وصف البند"></td>' +
      '<td><input data-f="qty" data-i="' + i + '" type="number" min="0" step="1" value="' + (it.qty || 0) + '"></td>' +
      '<td><input data-f="price" data-i="' + i + '" type="number" min="0" step="1" value="' + (it.price || 0) + '"></td>' +
      '<td><input data-f="disc" data-i="' + i + '" type="number" min="0" max="100" step="1" value="' + (it.disc || 0) + '"></td>' +
      '<td class="nowrap" data-line="' + i + '">' + U.money(line, cur()) + '</td>' +
      '<td><button class="btn sm danger" data-act="del-item" data-i="' + i + '">×</button></td></tr>';
  }
  function collectEditor() {
    if (!ed) return ed;
    const c = $('#d-client'); if (c) ed.clientId = c.value;
    const dt = $('#d-date'); if (dt) ed.date = dt.value;
    const du = $('#d-due'); if (du) ed.dueDate = du.value;
    const nt = $('#d-notes'); if (nt) ed.notes = nt.value;
    const tm = $('#d-terms'); if (tm) ed.terms = tm.value;
    const dc = $('#d-discount'); if (dc) ed.discount = Number(dc.value) || 0;
    const tx = $('#d-tax'); if (tx) ed.taxRate = Number(tx.value) || 0;
    U.$$('#items input[data-f]').forEach((inp) => {
      const i = Number(inp.dataset.i), f = inp.dataset.f;
      if (!ed.items[i]) return;
      ed.items[i][f] = f === 'desc' ? inp.value : (Number(inp.value) || 0);
    });
    return ed;
  }
  function refreshTotals() {
    const t = totals(ed);
    if ($('#t-sub')) $('#t-sub').textContent = U.money(t.sub, cur());
    if ($('#t-tax')) $('#t-tax').textContent = U.money(t.tax, cur());
    if ($('#t-total')) $('#t-total').textContent = U.money(t.total, cur());
    if ($('#t-words')) $('#t-words').textContent = U.tafqeet(t.total, cur() === 'ج.م' ? 'جنيهًا مصريًا' : cur());
    (ed.items || []).forEach((it, i) => {
      const cell = $('[data-line="' + i + '"]');
      if (cell) cell.textContent = U.money(U.round2((Number(it.qty) || 0) * (Number(it.price) || 0) * (1 - (Number(it.disc) || 0) / 100)), cur());
    });
  }
  function saveDoc() {
    collectEditor();
    if (!ed.items.length || !ed.items.some((it) => (Number(it.price) || 0) > 0)) { U.toast('أضف بندًا واحدًا بسعر على الأقل', 'warn'); return; }
    const data = db.get();
    if (!ed.number) ed.number = nextNumber(ed.type);
    const doc = Object.assign({}, ed, { items: ed.items.filter((it) => (it.desc || '').trim() || Number(it.price) > 0) });
    if (doc.id) {
      const i = data.docs.findIndex((d) => d.id === doc.id);
      doc.payments = data.docs[i].payments || [];
      doc.status = data.docs[i].status === 'paid' || data.docs[i].status === 'cancelled' ? data.docs[i].status : doc.status;
      data.docs[i] = doc;
    } else {
      doc.id = U.uid('doc'); doc.createdAt = new Date().toISOString();
      data.docs.unshift(doc);
    }
    db.save();
    ed = null;
    U.toast('تم حفظ ' + (doc.type === 'quote' ? 'عرض السعر' : 'الفاتورة') + ' ' + doc.number, 'good');
    go('docs');
  }

  /* ---------------- قائمة المستندات ---------------- */
  let df = { type: 'all', status: 'all', q: '' };
  function viewDocs() {
    let rows = docs().slice();
    if (df.type !== 'all') rows = rows.filter((d) => d.type === df.type);
    if (df.status !== 'all') rows = rows.filter((d) => statusOf(d) === df.status);
    if (df.q) { const q = df.q.toLowerCase(); rows = rows.filter((d) => (d.number + ' ' + clientById(d.clientId).name).toLowerCase().includes(q)); }
    rows = U.sortBy(rows, (d) => d.date + d.number, 'desc');
    return '<div class="toolbar">' +
      '<div class="search"><input id="df-q" type="search" placeholder="ابحث بالرقم أو العميل" value="' + esc(df.q) + '"></div>' +
      '<select id="df-type" style="max-width:160px"><option value="all">الكل</option>' +
        '<option value="invoice"' + (df.type === 'invoice' ? ' selected' : '') + '>فواتير</option>' +
        '<option value="quote"' + (df.type === 'quote' ? ' selected' : '') + '>عروض سعر</option></select>' +
      '<select id="df-status" style="max-width:170px"><option value="all">كل الحالات</option>' +
        Object.keys(DOC_STATUS).map((k) => '<option value="' + k + '"' + (df.status === k ? ' selected' : '') + '>' + DOC_STATUS[k].label + '</option>').join('') + '</select>' +
      '<div class="spacer"></div>' +
      '<button class="btn sm ghost" data-act="export-docs">CSV</button>' +
      '<button class="btn sm primary" data-act="new-inv">+ فاتورة</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr>' +
        '<th>الرقم</th><th>النوع</th><th>التاريخ</th><th>العميل</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th><th>الحالة</th><th></th></tr></thead><tbody>' +
        (rows.length ? rows.map((d) => {
          const t = totals(d), s = statusOf(d);
          return '<tr><td class="num nowrap bold">' + esc(d.number) + '</td>' +
            '<td>' + (d.type === 'invoice' ? '<span class="badge info">فاتورة</span>' : '<span class="badge muted">عرض</span>') + '</td>' +
            '<td class="nowrap">' + U.fmtDate(d.date) + '</td>' +
            '<td>' + esc(clientById(d.clientId).name) + '</td>' +
            '<td class="nowrap">' + U.money(t.total, cur()) + '</td>' +
            '<td class="nowrap">' + U.money(t.paid, cur()) + '</td>' +
            '<td class="nowrap">' + U.money(t.due, cur()) + '</td>' +
            '<td><span class="badge ' + DOC_STATUS[s].cls + '">' + DOC_STATUS[s].label + '</span></td>' +
            '<td><div class="t-actions">' +
              '<button class="btn sm ghost" data-act="open" data-id="' + d.id + '">فتح</button>' +
              '<button class="btn sm ghost" data-act="preview" data-id="' + d.id + '">معاينة</button>' +
              '<button class="btn sm ghost" data-act="print" data-id="' + d.id + '">طباعة</button>' +
              (d.type === 'quote' ? '<button class="btn sm ok" data-act="convert" data-id="' + d.id + '">فاتورة</button>' : '') +
              (d.type === 'invoice' && s !== 'paid' ? '<button class="btn sm ok" data-act="pay" data-id="' + d.id + '">تحصيل</button>' : '') +
              '<button class="btn sm danger" data-act="del-doc" data-id="' + d.id + '">حذف</button>' +
            '</div></td></tr>';
        }).join('') : '<tr><td colspan="9"><div class="empty"><span class="e-ico">◇</span>لا مستندات</div></td></tr>') +
      '</tbody></table></div></div>' +
      '<div class="row mt small muted"><span>الإجمالي: <b>' + U.money(U.sum(rows, (d) => totals(d).total), cur()) + '</b></span>' +
      '<span>المحصّل: <b>' + U.money(U.sum(rows, (d) => totals(d).paid), cur()) + '</b></span></div>';
  }

  /* ---------------- العملاء ---------------- */
  function viewClients() {
    return '<div class="toolbar"><div class="spacer"></div><button class="btn primary" data-act="add-client">+ عميل جديد</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr><th>العميل</th><th>الموبايل</th><th>العنوان</th><th>فواتير</th><th>إجمالي</th><th>مستحق</th><th></th></tr></thead><tbody>' +
      clients().map((c) => {
        const ds = docs().filter((d) => d.clientId === c.id && d.type === 'invoice' && d.status !== 'cancelled');
        return '<tr><td class="bold">' + esc(c.name) + '<div class="tiny muted">' + esc(c.email || '') + '</div></td>' +
          '<td class="num">' + esc(c.phone) + '</td><td class="small">' + esc(c.address || '-') + '</td>' +
          '<td>' + ds.length + '</td><td class="nowrap">' + U.money(U.sum(ds, (d) => totals(d).total), cur()) + '</td>' +
          '<td class="nowrap">' + U.money(U.sum(ds, (d) => totals(d).due), cur()) + '</td>' +
          '<td><div class="t-actions"><button class="btn sm ghost" data-act="edit-client" data-id="' + c.id + '">تعديل</button>' +
          '<button class="btn sm danger" data-act="del-client" data-id="' + c.id + '">حذف</button></div></td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }

  function clientForm(id) {
    const c = id ? clients().find((x) => x.id === id) : { name: '', phone: '', email: '', address: '', taxId: '' };
    const m = U.modal('<div class="form-grid">' +
      '<div class="field full"><label>الاسم</label><input id="c-name" value="' + esc(c.name) + '"></div>' +
      '<div class="field"><label>الموبايل</label><input id="c-phone" value="' + esc(c.phone) + '"></div>' +
      '<div class="field"><label>الإيميل</label><input id="c-email" value="' + esc(c.email) + '"></div>' +
      '<div class="field full"><label>العنوان</label><input id="c-address" value="' + esc(c.address) + '"></div>' +
      '<div class="field"><label>الرقم الضريبي</label><input id="c-tax" value="' + esc(c.taxId) + '"></div></div>',
      { title: id ? 'تعديل عميل' : 'عميل جديد', footer: '<button class="btn primary" data-save>حفظ</button><button class="btn ghost" data-close>إلغاء</button>' });
    m.el.querySelector('[data-save]').addEventListener('click', () => {
      const name = m.el.querySelector('#c-name').value.trim();
      if (!name) { U.toast('اكتب اسم العميل', 'warn'); return; }
      const data = db.get();
      const obj = { name, phone: m.el.querySelector('#c-phone').value.trim(), email: m.el.querySelector('#c-email').value.trim(), address: m.el.querySelector('#c-address').value.trim(), taxId: m.el.querySelector('#c-tax').value.trim() };
      if (id) Object.assign(data.clients.find((x) => x.id === id), obj);
      else data.clients.push(Object.assign({ id: U.uid('cl') }, obj));
      db.save(); m.close();
      if (ed && !id) ed.clientId = data.clients[data.clients.length - 1].id;
      render(); U.toast('تم الحفظ', 'good');
    });
  }

  /* ---------------- الإعدادات ---------------- */
  function viewSettings() {
    const st = S();
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>بيانات الشركة</h3></div>' +
        '<div class="col">' +
          '<div class="field"><label>الاسم</label><input id="s-company" value="' + esc(st.company) + '"></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label>الهاتف</label><input id="s-phone" value="' + esc(st.phone) + '"></div>' +
            '<div class="field"><label>الإيميل</label><input id="s-email" value="' + esc(st.email) + '"></div>' +
          '</div>' +
          '<div class="field"><label>العنوان</label><input id="s-address" value="' + esc(st.address) + '"></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label>الرقم الضريبي</label><input id="s-taxid" value="' + esc(st.taxId) + '"></div>' +
            '<div class="field"><label>العملة</label><input id="s-currency" value="' + esc(st.currency) + '"></div>' +
          '</div>' +
          '<div class="field"><label>اللوجو (PNG/JPG)</label>' +
            '<label class="logo-drop">اضغط لاختيار صورة<input type="file" id="s-logo" accept="image/*" hidden></label>' +
            '<div id="logo-prev">' + (st.logo ? '<img class="logo-prev" src="' + st.logo + '" alt="logo">' : '') + '</div></div>' +
          '<div class="field"><label>بيانات الدفع</label><textarea id="s-pay">' + esc(st.payInfo) + '</textarea></div>' +
          '<button class="btn primary" data-act="save-company">حفظ</button>' +
        '</div></div>' +
      '<div class="col">' +
        '<div class="card"><div class="card-h"><h3>افتراضيات المستند</h3></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label>نسبة الضريبة %</label><input id="s-tax" type="number" min="0" max="100" value="' + st.taxRate + '"></div>' +
            '<div class="field"><label>مدة السداد (يوم)</label><input id="s-days" type="number" min="0" value="' + (st.dueDays || 14) + '"></div>' +
            '<div class="field"><label>بادئة الفواتير</label><input id="s-invp" value="' + esc(st.invPrefix) + '"></div>' +
            '<div class="field"><label>بادئة العروض</label><input id="s-qtnp" value="' + esc(st.qtnPrefix) + '"></div>' +
          '</div>' +
          '<div class="field mt"><label>الشروط الافتراضية</label><textarea id="s-terms">' + esc(st.terms) + '</textarea></div>' +
          '<button class="btn primary mt" data-act="save-defaults">حفظ الافتراضيات</button>' +
        '</div>' +
        '<div class="card"><div class="card-h"><h3>البيانات</h3></div>' +
          '<div class="row"><button class="btn ghost" data-act="backup">نسخة احتياطية</button>' +
          '<label class="btn ghost" style="cursor:pointer">استعادة<input type="file" id="restore" accept="application/json" hidden></label></div>' +
          '<div class="divider"></div>' +
          '<button class="btn danger" data-act="reset">إعادة بيانات العرض</button>' +
          '<div class="small muted mt-s">كل البيانات محفوظة في متصفحك فقط — اعمل نسخة احتياطية دوريًا.</div>' +
        '</div>' +
      '</div></div>';
  }

  /* ---------------- طباعة ---------------- */
  function paperHTML(d) {
    const st = S(), c = clientById(d.clientId), t = totals(d);
    const title = d.type === 'invoice' ? 'فاتورة' : 'عرض سعر';
    return '<div class="paper" dir="rtl">' +
      '<div class="ph">' +
        '<div>' + (st.logo ? '<img class="logo" src="' + st.logo + '" alt="">' : '') +
          '<h2>' + esc(st.company) + '</h2>' +
          '<div class="muted" style="font-size:12px">' + esc(st.address) + '</div>' +
          '<div class="muted" style="font-size:12px">' + esc(st.phone) + (st.email ? ' · ' + esc(st.email) : '') + '</div>' +
          (st.taxId ? '<div class="muted" style="font-size:12px">الرقم الضريبي: ' + esc(st.taxId) + '</div>' : '') +
        '</div>' +
        '<div class="meta">' +
          '<div style="font-size:20px;font-weight:800">' + title + '</div>' +
          '<div>رقم: <b>' + esc(d.number) + '</b></div>' +
          '<div>التاريخ: ' + U.fmtDate(d.date) + '</div>' +
          '<div>' + (d.type === 'quote' ? 'صالح حتى: ' : 'الاستحقاق: ') + U.fmtDate(d.dueDate) + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;gap:20px;margin-bottom:14px">' +
        '<div style="font-size:12.5px"><div style="color:#6b7280;font-size:11px">فاتورة إلى</div>' +
          '<div style="font-weight:700;font-size:14px">' + esc(c.name) + '</div>' +
          '<div>' + esc(c.address || '') + '</div><div dir="ltr" style="text-align:right">' + esc(c.phone || '') + '</div>' +
          (c.taxId ? '<div>الرقم الضريبي: ' + esc(c.taxId) + '</div>' : '') + '</div>' +
        '<div style="font-size:12px;text-align:left"><div style="color:#6b7280;font-size:11px">الحالة</div>' +
          '<div style="font-weight:700">' + DOC_STATUS[statusOf(d)].label + '</div></div>' +
      '</div>' +
      '<table><thead><tr><th style="width:36px">#</th><th>الوصف</th><th style="width:60px">الكمية</th><th style="width:90px">السعر</th><th style="width:60px">خصم</th><th style="width:100px">الإجمالي</th></tr></thead><tbody>' +
      d.items.map((it, i) => {
        const line = U.round2((Number(it.qty) || 0) * (Number(it.price) || 0) * (1 - (Number(it.disc) || 0) / 100));
        return '<tr><td>' + (i + 1) + '</td><td>' + esc(it.desc) + '</td><td>' + (it.qty || 0) + '</td>' +
          '<td>' + U.money(it.price, '') + '</td><td>' + (it.disc ? it.disc + '%' : '-') + '</td>' +
          '<td>' + U.money(line, cur()) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<div class="totals"><table>' +
        '<tr><td>الإجمالي قبل الخصم</td><td style="text-align:left">' + U.money(t.sub, cur()) + '</td></tr>' +
        (t.disc ? '<tr><td>خصم</td><td style="text-align:left">- ' + U.money(t.disc, cur()) + '</td></tr>' : '') +
        (d.taxRate ? '<tr><td>ضريبة (' + d.taxRate + '%)</td><td style="text-align:left">' + U.money(t.tax, cur()) + '</td></tr>' : '') +
        '<tr class="grand"><td>الإجمالي</td><td style="text-align:left">' + U.money(t.total, cur()) + '</td></tr>' +
        (t.paid ? '<tr><td>المدفوع</td><td style="text-align:left">' + U.money(t.paid, cur()) + '</td></tr>' : '') +
        (t.paid ? '<tr><td><b>المتبقي</b></td><td style="text-align:left"><b>' + U.money(t.due, cur()) + '</b></td></tr>' : '') +
      '</table></div>' +
      '<div class="words"><b>فقط: </b>' + esc(U.tafqeet(t.total, cur() === 'ج.م' ? 'جنيهًا مصريًا' : cur())) + '</div>' +
      (d.notes ? '<div style="margin-top:12px;font-size:12px">' + esc(d.notes) + '</div>' : '') +
      '<div class="foot"><div><b>الشروط:</b> ' + esc(d.terms || st.terms || '') + '<br><b>الدفع:</b> ' + esc(st.payInfo || '') + '</div>' +
      '<div style="text-align:center;min-width:150px">التوقيع والختم<br><br>___________________</div></div>' +
      '</div>';
  }
  function printDoc(id) {
    const d = docs().find((x) => x.id === id);
    if (!d) return;
    const w = window.open('', '_blank', 'width=900,height=1000');
    if (!w) { U.toast('اسمح بالنوافذ المنبثقة للطباعة', 'warn'); return; }
    const css = Array.from(document.styleSheets).map((s) => { try { return Array.from(s.cssRules).map((r) => r.cssText).join('\n'); } catch (e) { return ''; } }).join('\n');
    w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(d.number) + '</title><style>' + css +
      '\nbody{background:#fff;margin:0;padding:0;color:#111}@page{size:A4;margin:10mm}</style></head><body>' + paperHTML(d) + '</body></html>');
    w.document.close();
    setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 400);
  }

  /* ---------------- أحداث ---------------- */
  function afterRender() {
    if (view === 'editor') {
      U.$$('#items input').forEach((inp) => inp.addEventListener('input', () => { collectEditor(); refreshTotals(); }));
      ['#d-discount', '#d-tax'].forEach((sel) => { const e = $(sel); if (e) e.addEventListener('input', () => { collectEditor(); refreshTotals(); }); });
      refreshTotals();
    }
    if (view === 'docs') {
      const q = $('#df-q');
      if (q) q.addEventListener('input', U.debounce(() => { df.q = q.value; render(); const n = $('#df-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250));
      const t = $('#df-type'); if (t) t.addEventListener('change', () => { df.type = t.value; render(); });
      const s = $('#df-status'); if (s) s.addEventListener('change', () => { df.status = s.value; render(); });
    }
    if (view === 'settings') {
      const lg = $('#s-logo');
      if (lg) lg.addEventListener('change', () => {
        const f = lg.files[0]; if (!f) return;
        if (f.size > 400 * 1024) { U.toast('الصورة كبيرة — استخدم صورة أقل من 400KB', 'warn'); return; }
        const fr = new FileReader();
        fr.onload = () => { S().logo = String(fr.result); db.save(); $('#logo-prev').innerHTML = '<img class="logo-prev" src="' + S().logo + '" alt="logo">'; U.toast('تم تحديث اللوجو', 'good'); };
        fr.readAsDataURL(f);
      });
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
    const tp = e.target.closest('[data-type]');
    if (tp && view === 'editor') { collectEditor(); ed.type = tp.dataset.type; ed.number = ''; render(); return; }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act, id = btn.dataset.id;
    if (act === 'new-inv') { ed = blankDoc('invoice'); go('editor'); return; }
    if (act === 'new-quote') { ed = blankDoc('quote'); go('editor'); return; }
    if (act === 'editor-clear') { ed = blankDoc(ed ? ed.type : 'invoice'); render(); return; }
    if (act === 'add-item') { collectEditor(); ed.items.push({ desc: '', qty: 1, price: 0, disc: 0 }); render(); return; }
    if (act === 'del-item') { collectEditor(); ed.items.splice(Number(btn.dataset.i), 1); if (!ed.items.length) ed.items.push({ desc: '', qty: 1, price: 0, disc: 0 }); render(); return; }
    if (act === 'save-doc') { saveDoc(); return; }
    if (act === 'quick-client') { clientForm(null); return; }
    if (act === 'open') { ed = JSON.parse(JSON.stringify(docs().find((d) => d.id === id))); go('editor'); return; }
    if (act === 'print') { printDoc(id); return; }
    if (act === 'preview') {
      const d = docs().find((x) => x.id === id);
      const m = U.modal('<div style="background:#e5e7eb;padding:10px;border-radius:10px;overflow:auto;max-height:70vh">' + paperHTML(d) + '</div>',
        { title: 'معاينة ' + d.number, wide: true, footer: '<button class="btn primary" data-do-print>طباعة</button><button class="btn ghost" data-close>إغلاق</button>' });
      m.el.querySelector('[data-do-print]').addEventListener('click', () => printDoc(id));
      return;
    }
    if (act === 'del-doc') {
      if (!(await U.confirm('حذف المستند نهائيًا؟', { ok: 'حذف' }))) return;
      db.get().docs = docs().filter((d) => d.id !== id); db.save(); render(); return;
    }
    if (act === 'convert') {
      const d = docs().find((x) => x.id === id);
      ed = JSON.parse(JSON.stringify(d)); ed.id = null; ed.type = 'invoice'; ed.number = ''; ed.status = 'draft';
      ed.date = U.todayISO(); ed.dueDate = U.addDays(U.todayISO(), 14); ed.payments = [];
      go('editor'); U.toast('راجع الفاتورة ثم احفظها', 'good'); return;
    }
    if (act === 'pay') {
      const d = docs().find((x) => x.id === id);
      const t = totals(d);
      const m = U.modal('<div class="col">' +
        '<div class="kv"><span class="k">إجمالي الفاتورة</span><span class="v">' + U.money(t.total, cur()) + '</span></div>' +
        '<div class="kv"><span class="k">المدفوع</span><span class="v">' + U.money(t.paid, cur()) + '</span></div>' +
        '<div class="kv"><span class="k">المتبقي</span><span class="v">' + U.money(t.due, cur()) + '</span></div>' +
        '<div class="form-grid mt"><div class="field"><label>المبلغ</label><input id="pay-amount" type="number" min="0" step="1" value="' + t.due + '"></div>' +
        '<div class="field"><label>التاريخ</label><input id="pay-date" type="date" value="' + U.todayISO() + '"></div>' +
        '<div class="field"><label>الطريقة</label><select id="pay-method">' + PAY_METHODS.map((p) => '<option>' + p + '</option>').join('') + '</select></div>' +
        '<div class="field"><label>ملاحظة</label><input id="pay-note" placeholder="اختياري"></div></div></div>',
        { title: 'تسجيل دفعة', footer: '<button class="btn primary" data-save>تسجيل</button><button class="btn ghost" data-close>إلغاء</button>' });
      m.el.querySelector('[data-save]').addEventListener('click', () => {
        const amount = Number(m.el.querySelector('#pay-amount').value) || 0;
        if (amount <= 0) { U.toast('أدخل مبلغًا صحيحًا', 'warn'); return; }
        d.payments = d.payments || [];
        d.payments.push({ id: U.uid('p'), date: m.el.querySelector('#pay-date').value, amount, method: m.el.querySelector('#pay-method').value, note: m.el.querySelector('#pay-note').value });
        db.save(); m.close(); render(); U.toast('تم تسجيل الدفعة', 'good');
      });
      return;
    }
    if (act === 'add-client') { clientForm(null); return; }
    if (act === 'edit-client') { clientForm(id); return; }
    if (act === 'del-client') {
      if (docs().some((d) => d.clientId === id)) { U.toast('العميل مرتبط بمستندات. لا يمكن حذفه.', 'warn'); return; }
      if (!(await U.confirm('حذف العميل؟', { ok: 'حذف' }))) return;
      db.get().clients = clients().filter((c) => c.id !== id); db.save(); render(); return;
    }
    if (act === 'export-docs') {
      const rows = [['الرقم', 'النوع', 'التاريخ', 'الاستحقاق', 'العميل', 'قبل الضريبة', 'الضريبة', 'الإجمالي', 'المدفوع', 'المتبقي', 'الحالة']];
      docs().forEach((d) => { const t = totals(d); rows.push([d.number, d.type === 'invoice' ? 'فاتورة' : 'عرض سعر', d.date, d.dueDate, clientById(d.clientId).name, t.sub, t.tax, t.total, t.paid, t.due, DOC_STATUS[statusOf(d)].label]); });
      U.csv(rows, 'documents.csv'); return;
    }
    if (act === 'save-company') {
      const st = S();
      st.company = $('#s-company').value.trim(); st.phone = $('#s-phone').value.trim(); st.email = $('#s-email').value.trim();
      st.address = $('#s-address').value.trim(); st.taxId = $('#s-taxid').value.trim(); st.currency = $('#s-currency').value.trim() || 'ج.م';
      st.payInfo = $('#s-pay').value;
      db.save(); U.toast('تم الحفظ', 'good'); go('dashboard'); return;
    }
    if (act === 'save-defaults') {
      const st = S();
      st.taxRate = Number($('#s-tax').value) || 0; st.dueDays = Number($('#s-days').value) || 14;
      st.invPrefix = $('#s-invp').value.trim() || 'INV'; st.qtnPrefix = $('#s-qtnp').value.trim() || 'QTN';
      st.terms = $('#s-terms').value;
      db.save(); U.toast('تم حفظ الافتراضيات', 'good'); return;
    }
    if (act === 'backup') { U.download('invoice-backup-' + U.todayISO() + '.json', db.exportJSON(), 'application/json'); return; }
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
