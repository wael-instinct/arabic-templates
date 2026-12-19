/* ==========================================================================
   كاشير — نقطة بيع أوفلاين سريعة (بدون سيرفر)
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const U = IB, { $, esc } = U;
  const KEY = 'offline-pos';

  function seed() {
    const today = U.todayISO();
    const p = (name, price, cost, cat, barcode) => ({ id: U.uid('pr'), name, price, cost, category: cat, barcode: barcode || '', active: true });
    const products = [
      p('شاي', 15, 4, 'مشروبات', '1001'), p('قهوة تركي', 25, 7, 'مشروبات', '1002'),
      p('نسكافيه', 35, 12, 'مشروبات', '1003'), p('عصير مانجو', 30, 12, 'مشروبات', '1004'),
      p('مياه 600 مل', 10, 4, 'مشروبات', '1005'), p('كولا', 20, 10, 'مشروبات', '1006'),
      p('فول وطعمية', 40, 15, 'أكل', '2001'), p('شكشوكة', 45, 16, 'أكل', '2002'),
      p('ساندوتش فراخ', 55, 22, 'أكل', '2003'), p('ساندوتش جبنة', 35, 12, 'أكل', '2004'),
      p('بيتزا صغيرة', 70, 28, 'أكل', '2005'), p('كرواسون', 25, 9, 'حلويات', '3001'),
      p('تشيز كيك', 45, 18, 'حلويات', '3002'), p('بسبوسة', 30, 10, 'حلويات', '3003')
    ];
    const mkSale = (daysAgo, items, method, hour) => {
      const sub = U.sum(items, (it) => it.price * it.qty);
      return {
        id: U.uid('sale'), no: 1000 + Math.floor(Math.random() * 9000), date: U.addDays(today, -daysAgo),
        time: String(hour).padStart(2, '0') + ':' + String(Math.floor(Math.random() * 59)).padStart(2, '0'),
        items, sub, disc: 0, tax: 0, total: sub, method, paid: sub, change: 0, status: 'paid'
      };
    };
    const it = (i, q) => ({ productId: products[i].id, name: products[i].name, price: products[i].price, qty: q });
    const sales = [
      mkSale(0, [it(0, 2), it(6, 1)], 'كاش', 9), mkSale(0, [it(1, 1), it(11, 2)], 'كاش', 10),
      mkSale(0, [it(8, 2), it(5, 2)], 'محفظة', 12), mkSale(0, [it(12, 1), it(2, 1)], 'كارت', 13),
      mkSale(0, [it(9, 3)], 'كاش', 14), mkSale(0, [it(4, 4), it(13, 2)], 'كاش', 15),
      mkSale(1, [it(7, 1), it(0, 3)], 'كاش', 11), mkSale(1, [it(10, 1)], 'محفظة', 18),
      mkSale(2, [it(3, 2), it(12, 2)], 'كاش', 12)
    ];
    return {
      settings: {
        name: 'كافيه النخلة', phone: '01000000000', currency: CFG.currency || 'ج.م',
        taxRate: 0, footer: 'شكرًا لزيارتكم — نراكم قريبًا', categories: ['مشروبات', 'أكل', 'حلويات']
      },
      products, sales, shifts: [], counter: 1000
    };
  }

  const db = U.Store(KEY, seed());
  const S = () => db.get().settings;
  const products = () => db.get().products;
  const sales = () => db.get().sales;
  const cur = () => S().currency || 'ج.م';
  const PAY = { cash: 'كاش', card: 'كارت', wallet: 'محفظة' };

  let cart = [];
  let payMethod = 'cash';
  let cartDisc = 0;
  let catFilter = 'all';
  let prodQ = '';

  /* ---------------- تنقل ---------------- */
  const NAV = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: '◈', title: 'لوحة التحكم' },
    { id: 'pos', label: 'بيع جديد', icon: '⌨', title: 'نقطة البيع' },
    { id: 'sales', label: 'المبيعات', icon: '☰', title: 'المبيعات' },
    { id: 'products', label: 'المنتجات', icon: '▦', title: 'المنتجات والأسعار' },
    { id: 'shift', label: 'تقفيل الوردية', icon: '▣', title: 'تقفيل الوردية' },
    { id: 'settings', label: 'الإعدادات', icon: '⚙', title: 'الإعدادات' }
  ];
  let view = 'dashboard';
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
    else if (view === 'pos') el.innerHTML = viewPos();
    else if (view === 'sales') el.innerHTML = viewSales();
    else if (view === 'products') el.innerHTML = viewProducts();
    else if (view === 'shift') el.innerHTML = viewShift();
    else if (view === 'settings') el.innerHTML = viewSettings();
    afterRender();
  }

  /* ---------------- الحسابات ---------------- */
  function cartTotals() {
    const sub = U.sum(cart, (l) => l.price * l.qty);
    const disc = Math.min(sub, Number(cartDisc) || 0);
    const base = sub - disc;
    const tax = U.round2(base * (Number(S().taxRate) || 0) / 100);
    return { sub, disc, tax, total: U.round2(base + tax) };
  }
  const todaySales = () => sales().filter((s) => s.date === U.todayISO() && s.status === 'paid');

  /* ---------------- لوحة التحكم ---------------- */
  function viewDash() {
    const t = todaySales();
    const revenue = U.sum(t, 'total');
    const items = U.sum(t, (s) => U.sum(s.items, (i) => i.qty));
    const topMap = {};
    sales().filter((s) => s.status === 'paid').forEach((s) => s.items.forEach((i) => { topMap[i.name] = (topMap[i.name] || 0) + i.qty; }));
    const top = Object.keys(topMap).map((k) => ({ name: k, q: topMap[k] })).sort((a, b) => b.q - a.q).slice(0, 6);
    const byMethod = { cash: 0, card: 0, wallet: 0 };
    t.forEach((s) => { byMethod[s.method] = (byMethod[s.method] || 0) + s.total; });
    return '<div class="grid g4 mb">' +
      '<div class="stat accent"><div class="k">مبيعات اليوم</div><div class="v">' + U.money(revenue, cur()) + '</div><div class="d">' + t.length + ' فاتورة</div></div>' +
      '<div class="stat"><div class="k">عدد الأصناف المباعة</div><div class="v">' + items + '</div><div class="d">اليوم</div></div>' +
      '<div class="stat"><div class="k">متوسط الفاتورة</div><div class="v">' + U.money(t.length ? U.round2(revenue / t.length) : 0, cur()) + '</div><div class="d">لكل عميل</div></div>' +
      '<div class="stat"><div class="k">نقدية متوقعة في الدرج</div><div class="v">' + U.money(byMethod.cash || 0, cur()) + '</div><div class="d">كاش فقط</div></div>' +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>ابدأ بيعًا سريعًا</h3><button class="btn primary" data-go="pos">فتح الكاشير</button></div>' +
        '<div class="grid auto">' + products().filter((p) => p.active !== false).slice(0, 8).map((p) =>
          '<div class="prod" data-quick="' + p.id + '"><div class="cat">' + esc(p.category) + '</div><div class="nm">' + esc(p.name) + '</div><div class="pr">' + U.money(p.price, cur()) + '</div></div>').join('') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>الأكثر مبيعًا</h3></div>' +
        '<div class="list">' + top.map((x) => '<div class="list-item"><div class="avatar">' + x.q + '</div><div style="flex:1">' + esc(x.name) + '</div>' +
          '<div class="small muted">' + x.q + ' وحدة</div></div>').join('') + '</div>' +
        '<div class="divider"></div>' +
        '<div class="row between small"><span>كاش <b>' + U.money(byMethod.cash || 0, cur()) + '</b></span>' +
        '<span>كارت <b>' + U.money(byMethod.card || 0, cur()) + '</b></span>' +
        '<span>محفظة <b>' + U.money(byMethod.wallet || 0, cur()) + '</b></span></div></div>' +
    '</div>';
  }

  /* ---------------- نقطة البيع ---------------- */
  function viewPos() {
    const cats = ['all'].concat(S().categories || []);
    let list = products().filter((p) => p.active !== false);
    if (catFilter !== 'all') list = list.filter((p) => p.category === catFilter);
    if (prodQ) { const q = prodQ.toLowerCase(); list = list.filter((p) => p.name.toLowerCase().includes(q) || (p.barcode || '').includes(q)); }
    const t = cartTotals();
    return '<div class="pos">' +
      '<div>' +
        '<div class="toolbar"><div class="search" style="flex:1;max-width:320px"><input id="pq" type="search" placeholder="بحث أو باركود ثم Enter" value="' + esc(prodQ) + '"></div>' +
        '<button class="btn sm ghost" data-act="scan">📷 مسح باركود</button></div>' +
        '<div class="row mb">' + cats.map((c) => '<button class="btn sm ' + (catFilter === c ? 'primary' : 'ghost') + '" data-cat="' + esc(c) + '">' + (c === 'all' ? 'الكل' : esc(c)) + '</button>').join('') + '</div>' +
        '<div id="scan-holder" class="mb"></div>' +
        '<div class="prod-grid">' + (list.length ? list.map((p) => '<div class="prod" data-add="' + p.id + '">' +
          '<div class="cat">' + esc(p.category) + '</div><div class="nm">' + esc(p.name) + '</div><div class="pr">' + U.money(p.price, cur()) + '</div></div>').join('') :
          '<div class="card"><div class="empty">لا منتجات مطابقة</div></div>') + '</div>' +
      '</div>' +
      '<div class="card cart"><div class="card-h"><h3>الفاتورة</h3><button class="btn sm ghost" data-act="clear">تفريغ</button></div>' +
        '<div class="cart-list">' + (cart.length ? cart.map((l, i) => '<div class="cart-item">' +
          '<div class="nm">' + esc(l.name) + '<div class="tiny muted">' + U.money(l.price, cur()) + '</div></div>' +
          '<div class="qty"><button data-qty="-1" data-i="' + i + '">−</button><span>' + l.qty + '</span><button data-qty="1" data-i="' + i + '">+</button></div>' +
          '<div class="bold nowrap">' + U.money(l.price * l.qty, cur()) + '</div></div>').join('') :
          '<div class="empty"><span class="e-ico">▦</span>اضغط على منتج لإضافته</div>') + '</div>' +
        '<div class="tot-row"><span>الإجمالي</span><span>' + U.money(t.sub, cur()) + '</span></div>' +
        '<div class="tot-row"><span>خصم</span><span><input id="c-disc" type="number" min="0" value="' + cartDisc + '" style="width:90px;padding:5px 8px;text-align:center"></span></div>' +
        (Number(S().taxRate) ? '<div class="tot-row"><span>ضريبة ' + S().taxRate + '%</span><span>' + U.money(t.tax, cur()) + '</span></div>' : '') +
        '<div class="tot-row grand"><span>المطلوب</span><span>' + U.money(t.total, cur()) + '</span></div>' +
        '<div class="pay-methods mt">' + Object.keys(PAY).map((k) => '<button class="' + (payMethod === k ? 'active' : '') + '" data-pay="' + k + '">' + PAY[k] + '</button>').join('') + '</div>' +
        '<div class="field mt-s"><label>المدفوع من العميل</label><input id="paid" type="number" min="0" value="' + (t.total || 0) + '"></div>' +
        '<div class="row between mt-s small"><span>الباقي للعميل</span><b id="change">0</b></div>' +
        '<button class="btn primary lg block mt" data-act="checkout"' + (cart.length ? '' : ' disabled') + '>إتمام البيع</button>' +
      '</div></div>';
  }

  function addToCart(id) {
    const p = products().find((x) => x.id === id);
    if (!p) return;
    const line = cart.find((l) => l.productId === id);
    if (line) line.qty++;
    else cart.push({ productId: id, name: p.name, price: p.price, qty: 1 });
    render();
  }

  function checkout() {
    if (!cart.length) return;
    const t = cartTotals();
    const paid = Number(($('#paid') || {}).value) || 0;
    if (payMethod === 'cash' && paid + 0.01 < t.total) { U.toast('المبلغ المدفوع أقل من المطلوب', 'warn'); return; }
    const data = db.get();
    data.counter = (data.counter || 1000) + 1;
    const sale = {
      id: U.uid('sale'), no: data.counter, date: U.todayISO(), time: U.nowTime(),
      items: JSON.parse(JSON.stringify(cart)), sub: t.sub, disc: t.disc, tax: t.tax, total: t.total,
      method: payMethod, paid: payMethod === 'cash' ? paid : t.total, change: payMethod === 'cash' ? U.round2(paid - t.total) : 0, status: 'paid'
    };
    data.sales.push(sale);
    db.save();
    cart = []; cartDisc = 0;
    render();
    showReceipt(sale);
  }

  function receiptHTML(s) {
    const st = S();
    return '<div class="receipt" dir="rtl">' +
      '<h3>' + esc(st.name) + '</h3>' +
      '<div class="c">' + esc(st.phone) + '</div>' +
      '<div class="c">' + U.fmtDate(s.date) + ' — ' + U.timeAr(s.time) + '</div>' +
      '<div class="c">فاتورة #' + s.no + '</div>' +
      '<table><thead><tr><th>الصنف</th><th>عدد</th><th>سعر</th><th>إجمالي</th></tr></thead><tbody>' +
      s.items.map((i) => '<tr><td>' + esc(i.name) + '</td><td>' + i.qty + '</td><td>' + i.price + '</td><td>' + (i.price * i.qty) + '</td></tr>').join('') +
      '</tbody></table>' +
      (s.disc ? '<div style="display:flex;justify-content:space-between"><span>خصم</span><span>- ' + s.disc + '</span></div>' : '') +
      (s.tax ? '<div style="display:flex;justify-content:space-between"><span>ضريبة</span><span>' + s.tax + '</span></div>' : '') +
      '<div class="tot"><span>الإجمالي</span><span>' + U.money(s.total, st.currency) + '</span></div>' +
      '<div style="display:flex;justify-content:space-between"><span>' + (PAY[s.method] || '') + '</span><span>' + U.money(s.paid, st.currency) + '</span></div>' +
      (s.change ? '<div style="display:flex;justify-content:space-between"><span>الباقي</span><span>' + U.money(s.change, st.currency) + '</span></div>' : '') +
      '<div class="c" style="margin-top:6px">' + esc(st.footer) + '</div>' +
      '<div class="c" style="font-size:9px">شكراً — ' + esc(st.name) + '</div></div>';
  }
  function showReceipt(s) {
    const m = U.modal('<div style="background:#e5e7eb;padding:12px;border-radius:10px;display:flex;justify-content:center">' + receiptHTML(s) + '</div>',
      { title: 'فاتورة #' + s.no, footer: '<button class="btn primary" data-print>طباعة الإيصال</button><button class="btn ghost" data-close>تم</button>' });
    m.el.querySelector('[data-print]').addEventListener('click', () => {
      U.printSection('<div class="sheet" style="width:80mm;padding:4mm;margin:0">' + receiptHTML(s) + '</div>', { title: 'إيصال ' + s.no, size: '80mm auto' });
    });
  }

  /* ---------------- المبيعات ---------------- */
  function viewSales() {
    const rows = U.sortBy(sales(), (s) => s.date + s.time, 'desc');
    return '<div class="toolbar"><div class="spacer"></div>' +
      '<button class="btn sm ghost" data-act="export-sales">CSV</button>' +
      '<button class="btn sm primary" data-go="pos">بيع جديد</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr><th>#</th><th>الوقت</th><th>الأصناف</th><th>الإجمالي</th><th>الطريقة</th><th>الحالة</th><th></th></tr></thead><tbody>' +
      rows.map((s) => '<tr><td class="num bold">' + s.no + '</td>' +
        '<td class="nowrap">' + U.fmtDate(s.date) + '<div class="tiny muted">' + U.timeAr(s.time) + '</div></td>' +
        '<td class="small">' + esc(s.items.map((i) => i.name + ' ×' + i.qty).join('، ')).slice(0, 60) + '</td>' +
        '<td class="nowrap bold">' + U.money(s.total, cur()) + '</td>' +
        '<td>' + (PAY[s.method] || s.method) + '</td>' +
        '<td><span class="badge ' + (s.status === 'refunded' ? 'bad' : 'good') + '">' + (s.status === 'refunded' ? 'مرتجعة' : 'مدفوعة') + '</span></td>' +
        '<td><div class="t-actions"><button class="btn sm ghost" data-act="view-sale" data-id="' + s.id + '">عرض</button>' +
        (s.status === 'paid' ? '<button class="btn sm danger" data-act="refund" data-id="' + s.id + '">إرجاع</button>' : '') + '</div></td></tr>').join('') +
      '</tbody></table></div></div>';
  }

  /* ---------------- المنتجات ---------------- */
  function viewProducts() {
    return '<div class="toolbar"><div class="spacer"></div>' +
      '<button class="btn sm primary" data-act="new-prod">+ منتج</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr><th>المنتج</th><th>التصنيف</th><th>الباركود</th><th>السعر</th><th>التكلفة</th><th>هامش</th><th></th></tr></thead><tbody>' +
      products().map((p) => '<tr><td class="bold">' + esc(p.name) + (p.active === false ? ' <span class="badge muted">موقوف</span>' : '') + '</td>' +
        '<td>' + esc(p.category) + '</td><td class="num">' + esc(p.barcode || '-') + '</td>' +
        '<td class="nowrap">' + U.money(p.price, cur()) + '</td><td class="nowrap">' + U.money(p.cost, cur()) + '</td>' +
        '<td class="nowrap">' + (p.price ? Math.round(((p.price - p.cost) / p.price) * 100) : 0) + '%</td>' +
        '<td><div class="t-actions"><button class="btn sm ghost" data-act="edit-prod" data-id="' + p.id + '">تعديل</button>' +
        '<button class="btn sm ghost" data-act="toggle-prod" data-id="' + p.id + '">' + (p.active === false ? 'تفعيل' : 'إيقاف') + '</button>' +
        '<button class="btn sm danger" data-act="del-prod" data-id="' + p.id + '">حذف</button></div></td></tr>').join('') +
      '</tbody></table></div></div>';
  }
  function productForm(id) {
    const p = id ? products().find((x) => x.id === id) : { name: '', price: 0, cost: 0, category: (S().categories || [])[0] || 'عام', barcode: '' };
    const m = U.modal('<div class="form-grid">' +
      '<div class="field full"><label>اسم المنتج</label><input id="p-name" value="' + esc(p.name) + '"></div>' +
      '<div class="field"><label>السعر</label><input id="p-price" type="number" min="0" value="' + p.price + '"></div>' +
      '<div class="field"><label>التكلفة</label><input id="p-cost" type="number" min="0" value="' + p.cost + '"></div>' +
      '<div class="field"><label>التصنيف</label><input id="p-cat" value="' + esc(p.category) + '" list="cats">' +
        '<datalist id="cats">' + (S().categories || []).map((c) => '<option value="' + esc(c) + '">').join('') + '</datalist></div>' +
      '<div class="field"><label>الباركود</label><input id="p-bc" value="' + esc(p.barcode) + '"></div></div>',
      { title: id ? 'تعديل منتج' : 'منتج جديد', footer: '<button class="btn primary" data-save>حفظ</button><button class="btn ghost" data-close>إلغاء</button>' });
    m.el.querySelector('[data-save]').addEventListener('click', () => {
      const name = m.el.querySelector('#p-name').value.trim();
      if (!name) { U.toast('اكتب اسم المنتج', 'warn'); return; }
      const obj = {
        name, price: Number(m.el.querySelector('#p-price').value) || 0, cost: Number(m.el.querySelector('#p-cost').value) || 0,
        category: m.el.querySelector('#p-cat').value.trim() || 'عام', barcode: m.el.querySelector('#p-bc').value.trim(), active: true
      };
      const data = db.get();
      if (id) Object.assign(data.products.find((x) => x.id === id), obj);
      else data.products.push(Object.assign({ id: U.uid('pr') }, obj));
      if (!(data.settings.categories || []).includes(obj.category)) { data.settings.categories = (data.settings.categories || []).concat(obj.category); }
      db.save(); m.close(); render(); U.toast('تم الحفظ', 'good');
    });
  }

  /* ---------------- تقفيل الوردية ---------------- */
  function viewShift() {
    const t = todaySales();
    const by = { cash: 0, card: 0, wallet: 0 };
    t.forEach((s) => { by[s.method] = (by[s.method] || 0) + s.total; });
    const total = U.sum(t, 'total');
    const refunds = sales().filter((s) => s.date === U.todayISO() && s.status === 'refunded');
    const items = U.sum(t, (s) => U.sum(s.items, (i) => i.qty));
    return '<div class="grid g4 mb">' +
      '<div class="stat accent"><div class="k">إجمالي الوردية</div><div class="v">' + U.money(total, cur()) + '</div><div class="d">' + t.length + ' فاتورة</div></div>' +
      '<div class="stat"><div class="k">كاش</div><div class="v">' + U.money(by.cash || 0, cur()) + '</div><div class="d">في الدرج</div></div>' +
      '<div class="stat"><div class="k">كارت + محفظة</div><div class="v">' + U.money((by.card || 0) + (by.wallet || 0), cur()) + '</div><div class="d">تحصيل إلكتروني</div></div>' +
      '<div class="stat"><div class="k">مرتجعات</div><div class="v">' + refunds.length + '</div><div class="d">' + U.money(U.sum(refunds, 'total'), cur()) + '</div></div>' +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>تفاصيل الوردية</h3><button class="btn sm ghost" data-act="print-z">طباعة تقرير Z</button></div>' +
        '<div class="kv"><span class="k">التاريخ</span><span class="v">' + U.fmtDateLong(U.todayISO()) + '</span></div>' +
        '<div class="kv"><span class="k">عدد الفواتير</span><span class="v">' + t.length + '</span></div>' +
        '<div class="kv"><span class="k">عدد الأصناف</span><span class="v">' + items + '</span></div>' +
        '<div class="kv"><span class="k">متوسط الفاتورة</span><span class="v">' + U.money(t.length ? U.round2(total / t.length) : 0, cur()) + '</span></div>' +
        '<div class="kv"><span class="k">أول فاتورة</span><span class="v">' + (t.length ? U.timeAr(U.sortBy(t, 'time')[0].time) : '-') + '</span></div>' +
        '<div class="kv"><span class="k">آخر فاتورة</span><span class="v">' + (t.length ? U.timeAr(U.sortBy(t, 'time', 'desc')[0].time) : '-') + '</span></div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h3>المبيعات بالساعة</h3></div>' +
        '<div class="bar-row">' + (() => {
          const hours = []; for (let h = 8; h <= 23; h++) hours.push({ h, v: U.sum(t.filter((s) => Number(s.time.slice(0, 2)) === h), 'total') });
          const mx = Math.max(1, ...hours.map((x) => x.v));
          return hours.map((x) => '<div class="b"><i style="height:' + Math.round((x.v / mx) * 100) + '%"></i><span class="tiny muted">' + x.h + '</span></div>').join('');
        })() + '</div></div></div>';
  }

  /* ---------------- الإعدادات ---------------- */
  function viewSettings() {
    const st = S();
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>بيانات المحل</h3></div><div class="col">' +
        '<div class="field"><label>الاسم</label><input id="s-name" value="' + esc(st.name) + '"></div>' +
        '<div class="form-grid"><div class="field"><label>الهاتف</label><input id="s-phone" value="' + esc(st.phone) + '"></div>' +
        '<div class="field"><label>العملة</label><input id="s-currency" value="' + esc(st.currency) + '"></div></div>' +
        '<div class="form-grid"><div class="field"><label>الضريبة %</label><input id="s-tax" type="number" min="0" max="100" value="' + st.taxRate + '"></div>' +
        '<div class="field"><label>نص أسفل الإيصال</label><input id="s-footer" value="' + esc(st.footer) + '"></div></div>' +
        '<div class="field"><label>التصنيفات (مفصولة بفاصلة)</label><input id="s-cats" value="' + esc((st.categories || []).join('، ')) + '"></div>' +
        '<button class="btn primary" data-act="save-settings">حفظ</button></div></div>' +
      '<div class="card"><div class="card-h"><h3>البيانات</h3></div>' +
        '<div class="row"><button class="btn ghost" data-act="backup">نسخة احتياطية</button>' +
        '<label class="btn ghost" style="cursor:pointer">استعادة<input type="file" id="restore" accept="application/json" hidden></label></div>' +
        '<div class="divider"></div><button class="btn danger" data-act="reset">إعادة بيانات العرض</button>' +
        '<div class="small muted mt-s">الكاشير يعمل بدون إنترنت. البيانات في هذا المتصفح فقط — صدّر نسخة احتياطية كل يوم.</div></div></div>';
  }

  /* ---------------- ماسح الباركود ---------------- */
  let scanning = false;
  async function startScan() {
    const holder = $('#scan-holder');
    if (!holder) return;
    holder.innerHTML = '<div class="scan-frame"><video id="scan-video" playsinline muted></video></div>';
    const video = $('#scan-video');
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
    catch (e) { holder.innerHTML = '<div class="empty">تعذر فتح الكاميرا — استخدم قارئ باركود USB أو اكتب الكود.</div>'; return; }
    video.srcObject = stream; await video.play(); scanning = true;
    const stop = () => { scanning = false; stream.getTracks().forEach((t) => t.stop()); };
    const onCode = (code) => {
      const p = products().find((x) => x.barcode === String(code).trim());
      if (p) { addToCart(p.id); U.toast('تمت إضافة ' + p.name, 'good'); } else U.toast('باركود غير مسجل: ' + code, 'warn');
    };
    if ('BarcodeDetector' in window) {
      const det = new window.BarcodeDetector({ formats: ['ean_13', 'code_128', 'qr_code', 'ean_8', 'upc_a'] });
      const loop = async () => { if (!scanning) return; try { const c = await det.detect(video); if (c && c.length) { onCode(c[0].rawValue); stop(); return; } } catch (e) {} setTimeout(loop, 350); };
      loop();
    } else if (window.ZXing && window.ZXing.BrowserMultiFormatReader) {
      const reader = new window.ZXing.BrowserMultiFormatReader();
      reader.decodeFromVideoDevice(null, video, (res) => { if (res && scanning) { onCode(res.getText()); stop(); reader.reset(); } }).catch(() => {});
    } else { holder.innerHTML = '<div class="empty">المتصفح لا يدعم القراءة بالكاميرا</div>'; stop(); }
  }

  /* ---------------- أحداث ---------------- */
  function afterRender() {
    if (view === 'pos') {
      const q = $('#pq');
      if (q) {
        q.addEventListener('input', U.debounce(() => { prodQ = q.value; render(); const n = $('#pq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 260));
        q.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter') return;
          const v = q.value.trim();
          const p = products().find((x) => x.barcode === v) || products().find((x) => x.name.includes(v));
          if (p) { addToCart(p.id); prodQ = ''; }
        });
      }
      const d = $('#c-disc'); if (d) d.addEventListener('input', () => { cartDisc = Number(d.value) || 0; render(); const n = $('#c-disc'); if (n) n.focus(); });
      const pd = $('#paid');
      const upd = () => {
        const t = cartTotals();
        const paid = Number(pd.value) || 0;
        const el = $('#change');
        if (el) el.textContent = U.money(Math.max(0, paid - t.total), cur());
      };
      if (pd) pd.addEventListener('input', upd);
      upd();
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
    const add = e.target.closest('[data-add], [data-quick]');
    if (add) { addToCart(add.dataset.add || add.dataset.quick); return; }
    const cat = e.target.closest('[data-cat]');
    if (cat) { catFilter = cat.dataset.cat; render(); return; }
    const pay = e.target.closest('[data-pay]');
    if (pay) { payMethod = pay.dataset.pay; render(); return; }
    const qbtn = e.target.closest('[data-qty]');
    if (qbtn) {
      const i = Number(qbtn.dataset.i), d = Number(qbtn.dataset.qty);
      cart[i].qty += d;
      if (cart[i].qty <= 0) cart.splice(i, 1);
      render(); return;
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act, id = btn.dataset.id;
    if (act === 'clear') { cart = []; cartDisc = 0; render(); return; }
    if (act === 'checkout') { checkout(); return; }
    if (act === 'scan') { startScan(); return; }
    if (act === 'view-sale') {
      const s = sales().find((x) => x.id === id);
      showReceipt(s); return;
    }
    if (act === 'refund') {
      const s = sales().find((x) => x.id === id);
      if (!(await U.confirm('إرجاع الفاتورة #' + s.no + ' بقيمة ' + U.money(s.total, cur()) + '؟', { ok: 'إرجاع' }))) return;
      s.status = 'refunded'; db.save(); render(); U.toast('تم تسجيل الإرجاع', 'good'); return;
    }
    if (act === 'new-prod') { productForm(null); return; }
    if (act === 'edit-prod') { productForm(id); return; }
    if (act === 'toggle-prod') { const p = products().find((x) => x.id === id); p.active = p.active === false; db.save(); render(); return; }
    if (act === 'del-prod') {
      if (!(await U.confirm('حذف المنتج؟', { ok: 'حذف' }))) return;
      db.get().products = products().filter((x) => x.id !== id); db.save(); render(); return;
    }
    if (act === 'export-sales') {
      const rows = [['رقم', 'التاريخ', 'الوقت', 'الإجمالي', 'الطريقة', 'الحالة', 'الأصناف']];
      sales().forEach((s) => rows.push([s.no, s.date, s.time, s.total, PAY[s.method] || s.method, s.status === 'paid' ? 'مدفوعة' : 'مرتجعة', s.items.map((i) => i.name + '×' + i.qty).join(' | ')]));
      U.csv(rows, 'pos-sales.csv'); return;
    }
    if (act === 'print-z') {
      const t = todaySales();
      const by = { cash: 0, card: 0, wallet: 0 };
      t.forEach((s) => { by[s.method] = (by[s.method] || 0) + s.total; });
      U.printSection('<div class="sheet" style="width:80mm;margin:0 auto;font-family:Tahoma">' +
        '<h2 style="text-align:center;margin:0">' + esc(S().name) + '</h2>' +
        '<div style="text-align:center;font-size:12px">تقرير Z — ' + U.fmtDateLong(U.todayISO()) + '</div><hr>' +
        '<div style="display:flex;justify-content:space-between"><span>عدد الفواتير</span><b>' + t.length + '</b></div>' +
        '<div style="display:flex;justify-content:space-between"><span>كاش</span><b>' + U.money(by.cash || 0, cur()) + '</b></div>' +
        '<div style="display:flex;justify-content:space-between"><span>كارت</span><b>' + U.money(by.card || 0, cur()) + '</b></div>' +
        '<div style="display:flex;justify-content:space-between"><span>محفظة</span><b>' + U.money(by.wallet || 0, cur()) + '</b></div><hr>' +
        '<div style="display:flex;justify-content:space-between;font-size:16px"><b>الإجمالي</b><b>' + U.money(U.sum(t, 'total'), cur()) + '</b></div>' +
        '<p style="margin-top:20px;font-size:11px;text-align:center">توقيع الكاشير: ______________</p></div>', { title: 'تقرير Z', size: '80mm auto' });
      return;
    }
    if (act === 'save-settings') {
      const st = S();
      st.name = $('#s-name').value.trim() || st.name; st.phone = $('#s-phone').value.trim();
      st.currency = $('#s-currency').value.trim() || 'ج.م';
      st.taxRate = Number($('#s-tax').value) || 0; st.footer = $('#s-footer').value;
      st.categories = $('#s-cats').value.split(/[،,]/).map((s) => s.trim()).filter(Boolean);
      db.save(); U.toast('تم الحفظ', 'good'); go('dashboard'); return;
    }
    if (act === 'backup') { U.download('pos-backup-' + U.todayISO() + '.json', db.exportJSON(), 'application/json'); return; }
    if (act === 'reset') {
      if (!(await U.confirm('استبدال البيانات ببيانات العرض؟', { ok: 'استبدال' }))) return;
      db.importJSON(JSON.stringify({ data: seed() })); cart = []; U.toast('تمت إعادة بيانات العرض', 'good'); go('dashboard'); return;
    }
  });

  buildNav();
  go('dashboard');
  U.registerSW('sw.js');
  if (CFG.piAppId && window.PiBridge) PiBridge.init(CFG).then(() => PiBridge.badge($('#piBadge')));
})();
