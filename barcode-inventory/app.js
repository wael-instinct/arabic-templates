/* ==========================================================================
   مخزون — إدارة مخزون بالباركود من كاميرا الموبايل (بدون سيرفر)
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const U = IB, { $, esc } = U;
  const KEY = 'barcode-inventory';

  function seed() {
    const today = U.todayISO();
    const it = (name, barcode, unit, qty, min, cost, price, cat) => ({ id: U.uid('it'), name, barcode, unit, qty, min, cost, price, category: cat, active: true });
    const items = [
      it('زيت عافية 1 لتر', '6221031001234', 'زجاجة', 24, 10, 55, 72, 'بقالة'),
      it('أرز مصري 1 كجم', '6221031002231', 'كيس', 8, 12, 28, 38, 'بقالة'),
      it('سكر 1 كجم', '6221031003238', 'كيس', 0, 10, 32, 42, 'بقالة'),
      it('شاي العروسة 100 فتلة', '6221031004235', 'علبة', 15, 6, 48, 65, 'مشروبات'),
      it('نسكافيه جولد 100 جم', '6221031005232', 'برطمان', 6, 4, 145, 190, 'مشروبات'),
      it('مياه نستله 6×600', '6221031006239', 'باكو', 30, 8, 22, 30, 'مشروبات'),
      it('صابون سائل 1 لتر', '6221031007236', 'زجاجة', 4, 6, 38, 55, 'منظفات'),
      it('كلور 1 لتر', '6221031008233', 'زجاجة', 18, 8, 12, 20, 'منظفات'),
      it('مناديل مطبخ', '6221031009230', 'رول', 42, 12, 15, 24, 'منظفات'),
      it('لبن جهينة 1 لتر', '6221031010237', 'كرتونة', 3, 12, 34, 42, 'ألبان')
    ];
    const moves = [
      { id: U.uid('mv'), itemId: items[0].id, type: 'in', qty: 24, note: 'فاتورة مورد #881', date: U.addDays(today, -3) },
      { id: U.uid('mv'), itemId: items[1].id, type: 'in', qty: 12, note: 'فاتورة مورد #881', date: U.addDays(today, -3) },
      { id: U.uid('mv'), itemId: items[1].id, type: 'out', qty: 4, note: 'بيع', date: U.addDays(today, -1) },
      { id: U.uid('mv'), itemId: items[2].id, type: 'out', qty: 10, note: 'بيع', date: U.addDays(today, -1) },
      { id: U.uid('mv'), itemId: items[8].id, type: 'in', qty: 42, note: 'فاتورة مورد #879', date: U.addDays(today, -6) }
    ];
    return {
      settings: { store: 'سوبر ماركت النور', phone: '01000000000', currency: CFG.currency || 'ج.م', scanSound: true },
      items, moves
    };
  }

  const db = U.Store(KEY, seed());
  const S = () => db.get().settings;
  const items = () => db.get().items;
  const moves = () => db.get().moves;
  const cur = () => S().currency || 'ج.م';
  const lowOf = (it) => it.qty <= 0 ? 'out' : it.qty <= it.min ? 'low' : 'ok';
  const itemByBarcode = (bc) => items().find((x) => x.barcode === String(bc).trim());
  const findItem = (q) => {
    const s = String(q || '').trim().toLowerCase();
    if (!s) return null;
    return itemByBarcode(s) || items().find((x) => x.name.toLowerCase().includes(s)) || null;
  };

  const NAV = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: '◈', title: 'لوحة التحكم' },
    { id: 'scan', label: 'مسح وتعديل', icon: '▣', title: 'مسح باركود وتعديل الكمية' },
    { id: 'items', label: 'الأصناف', icon: '☰', title: 'الأصناف' },
    { id: 'moves', label: 'الحركات', icon: '⇅', title: 'حركات المخزون' },
    { id: 'settings', label: 'الإعدادات', icon: '⚙', title: 'الإعدادات' }
  ];
  let view = 'dashboard';
  let activeId = null;
  let itemQ = '';

  function buildNav() {
    $('#nav').innerHTML = NAV.map((n) => '<button class="nav-item" data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
    $('#bottomnav').innerHTML = NAV.map((n) => '<button data-go="' + n.id + '"><span class="ico">' + n.icon + '</span>' + n.label + '</button>').join('');
  }
  function go(v) {
    view = v;
    const item = NAV.find((n) => n.id === v) || NAV[0];
    $('#viewTitle').textContent = item.title;
    $('#viewSub').textContent = S().store + ' · ' + U.fmtDateLong(U.todayISO());
    U.$$('[data-go]').forEach((b) => b.classList.toggle('active', b.dataset.go === view));
    render(); window.scrollTo({ top: 0 });
  }
  function render() {
    const el = $('#view');
    if (view === 'dashboard') el.innerHTML = viewDash();
    else if (view === 'scan') el.innerHTML = viewScan();
    else if (view === 'items') el.innerHTML = viewItems();
    else if (view === 'moves') el.innerHTML = viewMoves();
    else if (view === 'settings') el.innerHTML = viewSettings();
    afterRender();
  }

  function viewDash() {
    const low = items().filter((i) => lowOf(i) !== 'ok');
    const value = U.sum(items(), (i) => i.qty * i.cost);
    const todayMoves = moves().filter((m) => m.date === U.todayISO());
    return '<div class="grid g4 mb">' +
      '<div class="stat accent"><div class="k">عدد الأصناف</div><div class="v">' + items().length + '</div><div class="d">' + items().filter((i) => i.qty > 0).length + ' متوفر</div></div>' +
      '<div class="stat"><div class="k">أصناف تحت الحد</div><div class="v" style="color:var(--warn)">' + low.length + '</div><div class="d">تحتاج طلب توريد</div></div>' +
      '<div class="stat"><div class="k">قيمة المخزون (تكلفة)</div><div class="v">' + U.money(value, cur()) + '</div><div class="d">بسعر الشراء</div></div>' +
      '<div class="stat"><div class="k">حركات اليوم</div><div class="v">' + todayMoves.length + '</div><div class="d">' + todayMoves.filter((m) => m.type === 'in').length + ' وارد / ' + todayMoves.filter((m) => m.type === 'out').length + ' صادر</div></div>' +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>نواقص المخزون</h3><button class="btn sm primary" data-act="export-low">CSV</button></div>' +
        '<div class="list">' + (low.length ? low.map((i) => '<div class="inv-row ' + lowOf(i) + '">' +
          '<div style="flex:1;min-width:0"><div class="bold">' + esc(i.name) + '</div><div class="tiny muted num">' + esc(i.barcode) + '</div></div>' +
          '<div class="qty-badge">' + i.qty + '<small>الحد ' + i.min + '</small></div>' +
          '<button class="btn sm ok" data-act="restock" data-id="' + i.id + '">توريد</button></div>').join('') :
          '<div class="empty">كل الأصناف فوق الحد الأدنى</div>') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>آخر الحركات</h3></div>' +
        (moves().length ? U.sortBy(moves(), 'date', 'desc').slice(0, 8).map((m) => {
          const it = items().find((x) => x.id === m.itemId) || { name: 'محذوف' };
          return '<div class="move"><span class="badge ' + (m.type === 'in' ? 'good' : 'warn') + '">' + (m.type === 'in' ? 'وارد' : 'صادر') + '</span>' +
            '<span>' + esc(it.name) + '</span><span class="small muted">' + U.fmtDate(m.date) + '</span>' +
            '<span class="q ' + m.type + '">' + (m.type === 'in' ? '+' : '-') + m.qty + '</span></div>';
        }).join('') : '<div class="empty">لا حركات</div>') + '</div>' +
    '</div>';
  }

  function viewScan() {
    const it = activeId ? items().find((x) => x.id === activeId) : null;
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>مسح الباركود</h3></div>' +
        '<div class="field"><label>باركود أو اسم الصنف</label><div class="row nowrap">' +
          '<input id="sq" type="search" placeholder="امسح أو اكتب ثم Enter" style="flex:1"><button class="btn primary" data-act="find">بحث</button></div></div>' +
        '<div class="row mt"><button class="btn ghost" data-act="scan">📷 كاميرا الموبايل</button><button class="btn ghost" data-act="new-item">+ صنف جديد</button></div>' +
        '<div id="scan-holder" class="mt"></div>' +
        '<div class="divider"></div><div class="small muted">لو عندك قارئ باركود USB، اضغط على مربع البحث وامسح مباشرة.</div></div>' +
      '<div>' + (it ? scanPanel(it) : '<div class="card"><div class="card-h"><h3>اختيار سريع</h3></div><div class="list">' +
        U.sortBy(items(), (i) => i.qty).slice(0, 6).map((i) => '<div class="inv-row ' + lowOf(i) + '" data-act="open-item" data-id="' + i.id + '" style="cursor:pointer">' +
          '<div style="flex:1;min-width:0"><div class="bold">' + esc(i.name) + '</div><div class="tiny muted">' + esc(i.category) + '</div></div>' +
          '<div class="qty-badge">' + i.qty + '<small>' + esc(i.unit) + '</small></div></div>').join('') + '</div></div>') + '</div>' +
    '</div>';
  }

  function scanPanel(it) {
    const st = lowOf(it);
    return '<div class="card mb"><div class="card-h"><h3>' + esc(it.name) + '</h3>' +
      '<span class="badge ' + (st === 'ok' ? 'good' : st === 'low' ? 'warn' : 'bad') + '">' + (st === 'ok' ? 'متوفر' : st === 'low' ? 'تحت الحد' : 'نفد') + '</span></div>' +
      '<div class="row" style="align-items:center;gap:20px"><div><div class="big-count">' + it.qty + '</div><div class="small muted">' + esc(it.unit) + ' متاح</div></div>' +
      '<div><div class="kv"><span class="k">الحد الأدنى</span><span class="v">' + it.min + '</span></div>' +
      '<div class="kv"><span class="k">سعر الشراء</span><span class="v">' + U.money(it.cost, cur()) + '</span></div>' +
      '<div class="kv"><span class="k">سعر البيع</span><span class="v">' + U.money(it.price, cur()) + '</span></div></div></div>' +
      '<div class="divider"></div>' +
      '<div class="form-grid"><div class="field"><label>الكمية</label><input id="mv-qty" type="number" min="1" value="1"></div>' +
      '<div class="field"><label>ملاحظة</label><input id="mv-note" placeholder="فاتورة مورد / بيع"></div></div>' +
      '<div class="row mt"><button class="btn ok" data-act="move-in">+ وارد</button>' +
      '<button class="btn danger" data-act="move-out">− صادر</button>' +
      '<button class="btn ghost" data-act="edit-item">تعديل الصنف</button></div></div>' +
      '<div class="card"><div class="card-h"><h3>حركات الصنف</h3></div>' +
      (moves().filter((m) => m.itemId === it.id).length ? U.sortBy(moves().filter((m) => m.itemId === it.id), 'date', 'desc').slice(0, 8).map((m) =>
        '<div class="move"><span class="badge ' + (m.type === 'in' ? 'good' : 'warn') + '">' + (m.type === 'in' ? 'وارد' : 'صادر') + '</span>' +
        '<span>' + esc(m.note || '') + '</span><span class="small muted">' + U.fmtDate(m.date) + '</span>' +
        '<span class="q ' + m.type + '">' + (m.type === 'in' ? '+' : '-') + m.qty + '</span></div>').join('') : '<div class="empty">لا حركات</div>') + '</div>';
  }

  function applyMove(it, type, qty, note) {
    qty = Math.abs(Number(qty) || 0);
    if (!qty) { U.toast('أدخل كمية صحيحة', 'warn'); return; }
    if (type === 'out' && qty > it.qty) { U.toast('الكمية أكبر من المتاح (' + it.qty + ')', 'bad'); return; }
    it.qty = type === 'in' ? it.qty + qty : it.qty - qty;
    db.get().moves.push({ id: U.uid('mv'), itemId: it.id, type, qty, note: note || '', date: U.todayISO() });
    db.save(); render();
    U.toast((type === 'in' ? 'تم إضافة ' : 'تم خصم ') + qty + ' ' + it.unit, 'good');
  }

  function viewItems() {
    let list = items();
    if (itemQ) { const q = itemQ.toLowerCase(); list = list.filter((i) => (i.name + ' ' + i.barcode + ' ' + i.category).toLowerCase().includes(q)); }
    return '<div class="toolbar"><div class="search" style="max-width:320px"><input id="iq" type="search" placeholder="بحث بالاسم أو الباركود" value="' + esc(itemQ) + '"></div>' +
      '<div class="spacer"></div><button class="btn sm ghost" data-act="export-items">CSV</button><button class="btn sm primary" data-act="new-item">+ صنف</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr><th>الصنف</th><th>الباركود</th><th>التصنيف</th><th>الكمية</th><th>الحد</th><th>التكلفة</th><th>البيع</th><th></th></tr></thead><tbody>' +
      list.map((i) => '<tr><td class="bold">' + esc(i.name) + '<div class="tiny muted">' + esc(i.unit) + '</div></td>' +
        '<td class="num small">' + esc(i.barcode) + '</td><td>' + esc(i.category) + '</td>' +
        '<td><span class="badge ' + (lowOf(i) === 'ok' ? 'good' : lowOf(i) === 'low' ? 'warn' : 'bad') + '">' + i.qty + '</span></td>' +
        '<td class="small">' + i.min + '</td><td class="nowrap">' + U.money(i.cost, cur()) + '</td><td class="nowrap">' + U.money(i.price, cur()) + '</td>' +
        '<td><div class="t-actions"><button class="btn sm ghost" data-act="open-item" data-id="' + i.id + '">تعديل كمية</button>' +
        '<button class="btn sm ghost" data-act="edit-item" data-id="' + i.id + '">تفاصيل</button>' +
        '<button class="btn sm danger" data-act="del-item" data-id="' + i.id + '">حذف</button></div></td></tr>').join('') +
      '</tbody></table></div></div>';
  }

  function viewMoves() {
    const rows = U.sortBy(moves(), 'date', 'desc').slice(0, 100);
    return '<div class="toolbar"><div class="spacer"></div><button class="btn sm ghost" data-act="export-moves">CSV</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>الصنف</th><th>النوع</th><th>الكمية</th><th>ملاحظة</th></tr></thead><tbody>' +
      rows.map((m) => { const it = items().find((x) => x.id === m.itemId) || { name: 'محذوف', unit: '' };
        return '<tr><td class="nowrap">' + U.fmtDate(m.date) + '</td><td>' + esc(it.name) + '</td>' +
          '<td><span class="badge ' + (m.type === 'in' ? 'good' : 'warn') + '">' + (m.type === 'in' ? 'وارد' : 'صادر') + '</span></td>' +
          '<td class="bold">' + (m.type === 'in' ? '+' : '-') + m.qty + '</td><td class="small muted">' + esc(m.note) + '</td></tr>'; }).join('') +
      '</tbody></table></div></div>';
  }

  function itemForm(id) {
    const it = id ? items().find((x) => x.id === id) : { name: '', barcode: '', unit: 'قطعة', qty: 0, min: 5, cost: 0, price: 0, category: '' };
    const m = U.modal('<div class="form-grid">' +
      '<div class="field full"><label>اسم الصنف</label><input id="i-name" value="' + esc(it.name) + '"></div>' +
      '<div class="field"><label>الباركود</label><div class="row nowrap"><input id="i-bc" value="' + esc(it.barcode) + '" style="flex:1"><button class="btn sm ghost" data-gen>توليد</button></div></div>' +
      '<div class="field"><label>التصنيف</label><input id="i-cat" value="' + esc(it.category) + '"></div>' +
      '<div class="field"><label>الوحدة</label><input id="i-unit" value="' + esc(it.unit) + '"></div>' +
      '<div class="field"><label>الكمية الحالية</label><input id="i-qty" type="number" value="' + it.qty + '"></div>' +
      '<div class="field"><label>الحد الأدنى</label><input id="i-min" type="number" value="' + it.min + '"></div>' +
      '<div class="field"><label>سعر الشراء</label><input id="i-cost" type="number" value="' + it.cost + '"></div>' +
      '<div class="field"><label>سعر البيع</label><input id="i-price" type="number" value="' + it.price + '"></div></div>',
      { title: id ? 'بيانات الصنف' : 'صنف جديد', footer: '<button class="btn primary" data-save>حفظ</button><button class="btn ghost" data-close>إلغاء</button>' });
    const gen = m.el.querySelector('[data-gen]');
    if (gen) gen.addEventListener('click', () => { m.el.querySelector('#i-bc').value = '2' + String(Date.now()).slice(-12); });
    m.el.querySelector('[data-save]').addEventListener('click', () => {
      const name = m.el.querySelector('#i-name').value.trim();
      if (!name) { U.toast('اكتب اسم الصنف', 'warn'); return; }
      const obj = {
        name, barcode: m.el.querySelector('#i-bc').value.trim(), category: m.el.querySelector('#i-cat').value.trim() || 'عام',
        unit: m.el.querySelector('#i-unit').value.trim() || 'قطعة', min: Number(m.el.querySelector('#i-min').value) || 0,
        cost: Number(m.el.querySelector('#i-cost').value) || 0, price: Number(m.el.querySelector('#i-price').value) || 0, active: true
      };
      const data = db.get();
      if (id) {
        const old = data.items.find((x) => x.id === id);
        const newQty = Number(m.el.querySelector('#i-qty').value) || 0;
        if (newQty !== old.qty) data.moves.push({ id: U.uid('mv'), itemId: id, type: newQty > old.qty ? 'in' : 'out', qty: Math.abs(newQty - old.qty), note: 'تعديل يدوي', date: U.todayISO() });
        Object.assign(old, obj, { qty: newQty });
      } else {
        const qty = Number(m.el.querySelector('#i-qty').value) || 0;
        const ni = Object.assign({ id: U.uid('it'), qty }, obj);
        data.items.push(ni);
        if (qty) data.moves.push({ id: U.uid('mv'), itemId: ni.id, type: 'in', qty, note: 'رصيد افتتاحي', date: U.todayISO() });
        activeId = ni.id;
      }
      db.save(); m.close(); render(); U.toast('تم الحفظ', 'good');
    });
  }

  function viewSettings() {
    const st = S();
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>بيانات المخزن</h3></div><div class="col">' +
        '<div class="field"><label>اسم المكان</label><input id="s-store" value="' + esc(st.store) + '"></div>' +
        '<div class="form-grid"><div class="field"><label>الهاتف</label><input id="s-phone" value="' + esc(st.phone) + '"></div>' +
        '<div class="field"><label>العملة</label><input id="s-currency" value="' + esc(st.currency) + '"></div></div>' +
        '<button class="btn primary" data-act="save-settings">حفظ</button></div></div>' +
      '<div class="card"><div class="card-h"><h3>البيانات</h3></div>' +
        '<div class="row"><button class="btn ghost" data-act="backup">نسخة احتياطية</button>' +
        '<label class="btn ghost" style="cursor:pointer">استعادة<input type="file" id="restore" accept="application/json" hidden></label></div>' +
        '<div class="divider"></div><button class="btn danger" data-act="reset">إعادة بيانات العرض</button></div></div>';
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
    catch (e) { holder.innerHTML = '<div class="empty">تعذر فتح الكاميرا — استخدم قارئ USB أو اكتب الباركود.</div>'; return; }
    video.srcObject = stream; await video.play(); scanning = true;
    const stop = () => { scanning = false; stream.getTracks().forEach((t) => t.stop()); };
    const onCode = (code) => {
      const it = itemByBarcode(code);
      if (it) { activeId = it.id; render(); U.toast('تم العثور على ' + it.name, 'good'); }
      else U.toast('باركود غير مسجل — أضفه كصنف جديد', 'warn');
    };
    if ('BarcodeDetector' in window) {
      const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'code_128', 'upc_a', 'qr_code'] });
      const loop = async () => { if (!scanning) return; try { const c = await det.detect(video); if (c && c.length) { onCode(c[0].rawValue); stop(); return; } } catch (e) {} setTimeout(loop, 350); };
      loop();
    } else if (window.ZXing && window.ZXing.BrowserMultiFormatReader) {
      const reader = new window.ZXing.BrowserMultiFormatReader();
      reader.decodeFromVideoDevice(null, video, (res) => { if (res && scanning) { onCode(res.getText()); stop(); reader.reset(); } }).catch(() => {});
    } else { holder.innerHTML = '<div class="empty">المتصفح لا يدعم القراءة بالكاميرا</div>'; stop(); }
  }

  function afterRender() {
    if (view === 'scan') {
      const q = $('#sq');
      if (q) q.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        const it = findItem(q.value);
        if (it) { activeId = it.id; render(); } else U.toast('الصنف غير موجود', 'warn');
      });
    }
    if (view === 'items') {
      const q = $('#iq');
      if (q) q.addEventListener('input', U.debounce(() => { itemQ = q.value; render(); const n = $('#iq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250));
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
    const it = activeId ? items().find((x) => x.id === activeId) : null;
    if (act === 'find') { const x = findItem(($('#sq') || {}).value); if (x) { activeId = x.id; render(); } else U.toast('الصنف غير موجود', 'warn'); return; }
    if (act === 'scan') { startScan(); return; }
    if (act === 'open-item') { activeId = id; go('scan'); return; }
    if (act === 'new-item') { itemForm(null); return; }
    if (act === 'edit-item') { itemForm(id || activeId); return; }
    if (act === 'move-in') { if (it) applyMove(it, 'in', ($('#mv-qty') || {}).value, ($('#mv-note') || {}).value); return; }
    if (act === 'move-out') { if (it) applyMove(it, 'out', ($('#mv-qty') || {}).value, ($('#mv-note') || {}).value); return; }
    if (act === 'restock') { activeId = id; go('scan'); setTimeout(() => { const q = $('#mv-qty'); if (q) { q.focus(); q.select(); } }, 100); return; }
    if (act === 'del-item') {
      if (!(await U.confirm('حذف الصنف؟', { ok: 'حذف' }))) return;
      const data = db.get();
      data.items = data.items.filter((x) => x.id !== id);
      data.moves = data.moves.filter((m) => m.itemId !== id);
      if (activeId === id) activeId = null;
      db.save(); render(); return;
    }
    if (act === 'export-items' || act === 'export-low') {
      const list = act === 'export-low' ? items().filter((i) => lowOf(i) !== 'ok') : items();
      const rows = [['الصنف', 'الباركود', 'التصنيف', 'الوحدة', 'الكمية', 'الحد الأدنى', 'التكلفة', 'البيع']];
      list.forEach((i) => rows.push([i.name, i.barcode, i.category, i.unit, i.qty, i.min, i.cost, i.price]));
      U.csv(rows, act === 'export-low' ? 'low-stock.csv' : 'items.csv'); return;
    }
    if (act === 'export-moves') {
      const rows = [['التاريخ', 'الصنف', 'النوع', 'الكمية', 'ملاحظة']];
      moves().forEach((m) => { const i = items().find((x) => x.id === m.itemId) || { name: '' }; rows.push([m.date, i.name, m.type === 'in' ? 'وارد' : 'صادر', m.qty, m.note]); });
      U.csv(rows, 'moves.csv'); return;
    }
    if (act === 'save-settings') {
      const st = S();
      st.store = $('#s-store').value.trim() || st.store; st.phone = $('#s-phone').value.trim();
      st.currency = $('#s-currency').value.trim() || 'ج.م';
      db.save(); U.toast('تم الحفظ', 'good'); go('dashboard'); return;
    }
    if (act === 'backup') { U.download('inventory-backup-' + U.todayISO() + '.json', db.exportJSON(), 'application/json'); return; }
    if (act === 'reset') {
      if (!(await U.confirm('استبدال البيانات ببيانات العرض؟', { ok: 'استبدال' }))) return;
      db.importJSON(JSON.stringify({ data: seed() })); activeId = null; U.toast('تمت إعادة بيانات العرض', 'good'); go('dashboard'); return;
    }
  });

  buildNav();
  go('dashboard');
  U.registerSW('sw.js');
  if (CFG.piAppId && window.PiBridge) PiBridge.init(CFG).then(() => PiBridge.badge($('#piBadge')));
})();
