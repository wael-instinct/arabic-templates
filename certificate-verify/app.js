/* ==========================================================================
   شهادة — إصدار شهادات بباركود تحقق (بدون سيرفر)
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const U = IB, { $, esc } = U;
  const KEY = 'certificate-verify';

  const TPL = { gold: 'ذهبي كلاسيك', dark: 'داكن Web3', teal: 'أخضر هادئ' };
  function code(prefix) {
    const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = ''; for (let i = 0; i < 8; i++) s += ch[Math.floor(Math.random() * ch.length)];
    return (prefix || 'CERT') + '-' + s;
  }
  function seed() {
    const today = U.todayISO();
    return {
      settings: {
        issuer: 'أكاديمية النخبة للتدريب', signer: 'م. هالة سمير — مدير التدريب', phone: '01000000000',
        logo: '', prefix: 'CERT', tpl: 'gold', note: 'هذه الشهادة صادرة إلكترونيًا ويمكن التحقق منها بالكود أو QR.',
        baseUrl: ''
      },
      certs: [
        { id: U.uid('c'), code: code('CERT'), name: 'أحمد سعيد محمود', course: 'أساسيات التصميم الجرافيكي', hours: 30, date: U.addDays(today, -40), tpl: 'gold', signer: 'م. هالة سمير' },
        { id: U.uid('c'), code: code('CERT'), name: 'منى إبراهيم', course: 'التسويق الرقمي للمشروعات الصغيرة', hours: 24, date: U.addDays(today, -20), tpl: 'gold', signer: 'م. هالة سمير' },
        { id: U.uid('c'), code: code('CERT'), name: 'محمود عبد الله', course: 'Excel لتحليل البيانات', hours: 18, date: U.addDays(today, -12), tpl: 'teal', signer: 'م. هالة سمير' },
        { id: U.uid('c'), code: code('CERT'), name: 'سارة حسن', course: 'أساسيات التصميم الجرافيكي', hours: 30, date: U.addDays(today, -5), tpl: 'gold', signer: 'م. هالة سمير' }
      ]
    };
  }

  const db = U.Store(KEY, seed());
  const S = () => db.get().settings;
  const certs = () => db.get().certs;

  function qr(text, cell) {
    try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag(cell || 3, 1); } catch (e) { return ''; }
  }
  function verifyUrl(c) {
    const base = (S().baseUrl || '').replace(/\/$/, '');
    if (base) return base + '?code=' + encodeURIComponent(c.code);
    return location.origin + location.pathname.replace(/[^/]*$/, '') + 'verify.html?code=' + encodeURIComponent(c.code);
  }

  /* ---------------- تنقل ---------------- */
  const NAV = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: '◈', title: 'لوحة التحكم' },
    { id: 'issue', label: 'إصدار شهادات', icon: '＋', title: 'إصدار شهادات' },
    { id: 'list', label: 'الشهادات', icon: '☰', title: 'كل الشهادات' },
    { id: 'verify', label: 'تحقق', icon: '✓', title: 'التحقق من شهادة' },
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
    $('#viewSub').textContent = S().issuer + ' · ' + certs().length + ' شهادة';
    U.$$('[data-go]').forEach((b) => b.classList.toggle('active', b.dataset.go === view));
    render(); window.scrollTo({ top: 0 });
  }
  function render() {
    const el = $('#view');
    if (view === 'dashboard') el.innerHTML = viewDash();
    else if (view === 'issue') el.innerHTML = viewIssue();
    else if (view === 'list') el.innerHTML = viewList();
    else if (view === 'verify') el.innerHTML = viewVerify();
    else if (view === 'settings') el.innerHTML = viewSettings();
    afterRender();
  }

  function viewDash() {
    const today = U.todayISO();
    const month = certs().filter((c) => U.monthKey(c.date) === U.monthKey(today));
    const courses = {};
    certs().forEach((c) => { courses[c.course] = (courses[c.course] || 0) + 1; });
    const top = Object.keys(courses).map((k) => ({ k, n: courses[k] })).sort((a, b) => b.n - a.n).slice(0, 4);
    return '<div class="grid g4 mb">' +
      '<div class="stat accent"><div class="k">إجمالي الشهادات</div><div class="v">' + certs().length + '</div><div class="d">صادرة</div></div>' +
      '<div class="stat"><div class="k">هذا الشهر</div><div class="v">' + month.length + '</div><div class="d">' + U.fmtDateLong(today) + '</div></div>' +
      '<div class="stat"><div class="k">عدد الدورات</div><div class="v">' + Object.keys(courses).length + '</div><div class="d">مختلفة</div></div>' +
      '<div class="stat"><div class="k">آخر شهادة</div><div class="v" style="font-size:16px">' + (certs().length ? esc(U.sortBy(certs(), 'date', 'desc')[0].name.split(' ')[0]) : '-') + '</div><div class="d">' + (certs().length ? U.fmtDate(U.sortBy(certs(), 'date', 'desc')[0].date) : '') + '</div></div>' +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>أحدث الشهادات</h3><button class="btn sm primary" data-go="issue">+ إصدار</button></div>' +
        '<div class="list">' + U.sortBy(certs(), 'date', 'desc').slice(0, 5).map((c) =>
          '<div class="list-item"><div class="avatar">' + esc(U.initials(c.name)) + '</div>' +
          '<div style="flex:1;min-width:0"><div class="bold">' + esc(c.name) + '</div><div class="small muted">' + esc(c.course) + '</div></div>' +
          '<button class="btn sm ghost" data-act="preview" data-id="' + c.id + '">عرض</button></div>').join('') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>معاينة القالب</h3></div>' +
        '<div style="background:#0b1220;padding:10px;border-radius:12px;overflow:auto">' +
        (certs()[0] ? certHTML(certs()[0]) : '<div class="empty">لا شهادات</div>') + '</div></div></div>';
  }

  function viewIssue() {
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>بيانات الشهادة</h3></div><div class="col">' +
        '<div class="field"><label>اسم المتدرب</label><input id="c-name" placeholder="الاسم كما سيظهر في الشهادة"></div>' +
        '<div class="field"><label>الدورة / البرنامج</label><input id="c-course" placeholder="مثال: أساسيات التصميم الجرافيكي"></div>' +
        '<div class="form-grid"><div class="field"><label>عدد الساعات</label><input id="c-hours" type="number" min="0" value="20"></div>' +
        '<div class="field"><label>تاريخ الإصدار</label><input id="c-date" type="date" value="' + U.todayISO() + '"></div></div>' +
        '<div class="field"><label>التوقيع</label><input id="c-signer" value="' + esc(S().signer) + '"></div>' +
        '<div class="field"><label>القالب</label><div class="tpl-grid" id="tpls">' +
          Object.keys(TPL).map((k) => '<div class="tpl' + (S().tpl === k ? ' active' : '') + '" data-tpl="' + k + '">' + TPL[k] + '</div>').join('') + '</div></div>' +
        '<button class="btn primary" data-act="issue">إصدار الشهادة</button>' +
        '<div class="divider"></div>' +
        '<div class="field"><label>إصدار جماعي (اسم في كل سطر)</label><textarea id="c-bulk" placeholder="أحمد سعيد&#10;منى إبراهيم"></textarea>' +
        '<span class="hint">تُصدر بنفس الدورة والساعات والتاريخ.</span></div>' +
        '<button class="btn ghost" data-act="issue-bulk">إصدار لكل الأسماء</button>' +
      '</div></div>' +
      '<div class="card"><div class="card-h"><h3>شكل الشهادة</h3><span class="small muted">A4 أفقي</span></div>' +
        '<div style="background:#0b1220;padding:10px;border-radius:12px;overflow:auto" id="live-prev">' +
        certHTML({ code: 'CERT-XXXXXXXX', name: ($('#c-name') || {}).value || 'اسم المتدرب', course: ($('#c-course') || {}).value || 'اسم الدورة', hours: 20, date: U.todayISO(), tpl: S().tpl, signer: S().signer }) +
        '</div></div></div>';
  }

  function certHTML(c) {
    const st = S();
    const tpl = c.tpl || st.tpl || 'gold';
    return '<div class="cert-paper ' + tpl + '"><div class="cert-inner">' +
      '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<div>' + (st.logo ? '<img class="cert-logo" src="' + st.logo + '" alt="">' : '<div style="font-weight:800;font-size:15px">' + esc(st.issuer) + '</div>') + '</div>' +
        '<div class="cert-title">شهادة إتمام</div>' +
        '<div style="font-size:10px;opacity:.6;text-align:left">' + esc(c.code) + '</div>' +
      '</div>' +
      '<div style="text-align:center;margin-top:2%;font-size:clamp(10px,1.2vw,13px);opacity:.7">تشهد بأن</div>' +
      '<div class="cert-name">' + esc(c.name) + '</div>' +
      '<div class="cert-course">قد أتم بنجاح برنامج <b>' + esc(c.course) + '</b>' +
        (c.hours ? ' بواقع <b>' + c.hours + '</b> ساعة تدريبية' : '') + '، واجتاز متطلباته.</div>' +
      '<div class="cert-meta">' +
        '<div style="text-align:center"><div style="border-top:1px solid currentColor;padding-top:4px;min-width:120px">' + esc(c.signer || st.signer) + '</div>' +
        '<div style="font-size:9px;opacity:.6">التوقيع</div></div>' +
        '<div class="cert-qr">' + qr('CERT:' + c.code, 2) + '</div>' +
        '<div style="text-align:center"><div>' + U.fmtDate(c.date) + '</div><div style="font-size:9px;opacity:.6">تاريخ الإصدار</div></div>' +
      '</div></div></div>';
  }

  function issue() {
    const name = $('#c-name').value.trim(), course = $('#c-course').value.trim();
    if (!name || !course) { U.toast('اكتب الاسم واسم الدورة', 'warn'); return; }
    const c = {
      id: U.uid('c'), code: code(S().prefix || 'CERT'), name, course,
      hours: Number($('#c-hours').value) || 0, date: $('#c-date').value || U.todayISO(),
      tpl: S().tpl, signer: $('#c-signer').value.trim()
    };
    db.get().certs.unshift(c); db.save();
    $('#c-name').value = ''; $('#c-course').value = '';
    render(); U.toast('تم إصدار ' + c.code, 'good');
    showCert(c);
  }
  function issueBulk() {
    const names = ($('#c-bulk').value || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const course = $('#c-course').value.trim();
    if (!names.length) { U.toast('اكتب اسمًا واحدًا على الأقل', 'warn'); return; }
    if (!course) { U.toast('اكتب اسم الدورة أولاً', 'warn'); return; }
    const hours = Number($('#c-hours').value) || 0, date = $('#c-date').value || U.todayISO(), signer = $('#c-signer').value.trim();
    names.forEach((n) => db.get().certs.unshift({ id: U.uid('c'), code: code(S().prefix), name: n, course, hours, date, tpl: S().tpl, signer }));
    db.save(); $('#c-bulk').value = ''; render();
    U.toast('تم إصدار ' + names.length + ' شهادة', 'good');
  }

  function showCert(c) {
    const m = U.modal('<div style="background:#0b1220;padding:10px;border-radius:12px;overflow:auto">' + certHTML(c) + '</div>',
      { title: c.name + ' — ' + c.code, wide: true, footer: '<button class="btn primary" data-print>طباعة A4</button>' +
        '<button class="btn ghost" data-link>نسخ رابط التحقق</button><button class="btn ghost" data-close>إغلاق</button>' });
    m.el.querySelector('[data-print]').addEventListener('click', () => printCert(c));
    m.el.querySelector('[data-link]').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(verifyUrl(c)); U.toast('تم نسخ الرابط', 'good'); } catch (e) { U.toast(verifyUrl(c), 'warn', 5000); }
    });
  }
  function printCert(c) {
    const w = window.open('', '_blank', 'width=1100,height=800');
    if (!w) { U.toast('اسمح بالنوافذ المنبثقة', 'warn'); return; }
    const css = Array.from(document.styleSheets).map((s) => { try { return Array.from(s.cssRules).map((r) => r.cssText).join('\n'); } catch (e) { return ''; } }).join('\n');
    w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(c.code) + '</title><style>' + css +
      '\nbody{margin:0;background:#fff}.cert-paper{box-shadow:none;max-width:none;width:297mm;height:210mm;border-radius:0}@page{size:A4 landscape;margin:0}</style></head><body>' +
      certHTML(c) + '</body></html>');
    w.document.close();
    setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 400);
  }

  function viewList() {
    return '<div class="toolbar"><div class="search" style="max-width:320px"><input id="lq" type="search" placeholder="بحث بالاسم أو الكود"></div>' +
      '<div class="spacer"></div><button class="btn sm ghost" data-act="export">CSV</button><button class="btn sm primary" data-go="issue">+ شهادة</button></div>' +
      '<div class="card card-pad-0"><div class="table-wrap"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الدورة</th><th>الساعات</th><th>التاريخ</th><th></th></tr></thead><tbody id="cbody">' +
      certs().map((c) => '<tr data-n="' + esc(c.name.toLowerCase()) + '" data-c="' + esc(c.code.toLowerCase()) + '">' +
        '<td class="num small">' + esc(c.code) + '</td><td class="bold">' + esc(c.name) + '</td><td>' + esc(c.course) + '</td>' +
        '<td>' + c.hours + '</td><td class="nowrap">' + U.fmtDate(c.date) + '</td>' +
        '<td><div class="t-actions"><button class="btn sm ghost" data-act="preview" data-id="' + c.id + '">عرض</button>' +
        '<button class="btn sm ghost" data-act="print" data-id="' + c.id + '">طباعة</button>' +
        '<button class="btn sm danger" data-act="del" data-id="' + c.id + '">حذف</button></div></td></tr>').join('') +
      '</tbody></table></div></div>';
  }

  function viewVerify() {
    return '<div class="card" style="max-width:620px;margin:0 auto"><div class="card-h"><h3>تحقق من شهادة</h3></div>' +
      '<div class="field"><label>كود الشهادة</label><div class="row nowrap"><input id="vq" placeholder="CERT-XXXXXXXX" style="flex:1"><button class="btn primary" data-act="do-verify">تحقق</button></div></div>' +
      '<div class="row mt"><button class="btn ghost" data-act="scan">📷 مسح QR</button><a class="btn ghost" href="verify.html" target="_blank" rel="noopener">فتح صفحة التحقق العامة</a></div>' +
      '<div id="vres" class="mt"></div></div>';
  }
  function doVerify(codeStr) {
    const q = String(codeStr || '').trim().replace(/^CERT:/i, '').toUpperCase();
    const c = certs().find((x) => x.code.toUpperCase() === q);
    const box = $('#vres');
    if (!box) return;
    box.innerHTML = c ?
      '<div class="verify-card verify-ok"><div class="badge good mb">شهادة صحيحة</div>' +
      '<div class="bold" style="font-size:18px">' + esc(c.name) + '</div>' +
      '<div class="muted mt-s">' + esc(c.course) + '</div>' +
      '<div class="kv mt"><span class="k">الكود</span><span class="v num">' + esc(c.code) + '</span></div>' +
      '<div class="kv"><span class="k">تاريخ الإصدار</span><span class="v">' + U.fmtDate(c.date) + '</span></div>' +
      '<div class="kv"><span class="k">الساعات</span><span class="v">' + c.hours + '</span></div>' +
      '<div class="kv"><span class="k">الجهة</span><span class="v">' + esc(S().issuer) + '</span></div></div>' :
      '<div class="verify-card verify-bad"><div class="badge bad mb">لا توجد شهادة بهذا الكود</div>' +
      '<div class="small muted">تأكد من الكود أو امسح QR المطبوع على الشهادة. لو الشهادة صادرة من جهاز آخر، استورد ملف سجل الشهادات من الإعدادات.</div></div>';
  }

  function viewSettings() {
    const st = S();
    return '<div class="grid g2" style="align-items:start">' +
      '<div class="card"><div class="card-h"><h3>بيانات الجهة</h3></div><div class="col">' +
        '<div class="field"><label>اسم الجهة</label><input id="s-issuer" value="' + esc(st.issuer) + '"></div>' +
        '<div class="field"><label>التوقيع الافتراضي</label><input id="s-signer" value="' + esc(st.signer) + '"></div>' +
        '<div class="form-grid"><div class="field"><label>الهاتف</label><input id="s-phone" value="' + esc(st.phone) + '"></div>' +
        '<div class="field"><label>بادئة الكود</label><input id="s-prefix" value="' + esc(st.prefix) + '"></div></div>' +
        '<div class="field"><label>اللوجو</label><label class="btn ghost" style="cursor:pointer">اختيار صورة<input type="file" id="s-logo" accept="image/*" hidden></label>' +
          (st.logo ? '<img src="' + st.logo + '" style="max-height:50px;margin-top:8px" alt="">' : '') + '</div>' +
        '<div class="field"><label>رابط موقع التحقق (اختياري)</label><input id="s-base" value="' + esc(st.baseUrl) + '" placeholder="https://example.com/verify.html"></div>' +
        '<button class="btn primary" data-act="save-settings">حفظ</button></div></div>' +
      '<div class="card"><div class="card-h"><h3>القالب الافتراضي</h3></div>' +
        '<div class="tpl-grid">' + Object.keys(TPL).map((k) => '<div class="tpl' + (st.tpl === k ? ' active' : '') + '" data-tpl="' + k + '">' + TPL[k] + '</div>').join('') + '</div>' +
        '<div class="divider"></div><div class="card-h"><h3>سجل الشهادات</h3></div>' +
        '<div class="row"><button class="btn ghost" data-act="export">تصدير CSV</button><button class="btn ghost" data-act="backup">نسخة احتياطية</button>' +
        '<label class="btn ghost" style="cursor:pointer">استعادة<input type="file" id="restore" accept="application/json" hidden></label></div>' +
        '<div class="small muted mt-s">لنشر التحقق للجميع: ارفع ملف السجل (JSON) مع صفحة verify.html على موقعك، أو اربط قاعدة بياناتك لاحقًا.</div></div></div>';
  }

  /* ---------------- أحداث ---------------- */
  function afterRender() {
    if (view === 'issue') {
      const upd = U.debounce(() => {
        const box = $('#live-prev');
        if (!box) return;
        box.innerHTML = certHTML({
          code: 'CERT-XXXXXXXX', name: ($('#c-name') || {}).value || 'اسم المتدرب',
          course: ($('#c-course') || {}).value || 'اسم الدورة', hours: Number(($('#c-hours') || {}).value) || 0,
          date: ($('#c-date') || {}).value || U.todayISO(), tpl: S().tpl, signer: ($('#c-signer') || {}).value || S().signer
        });
      }, 250);
      ['#c-name', '#c-course', '#c-hours', '#c-date', '#c-signer'].forEach((sel) => { const e = $(sel); if (e) e.addEventListener('input', upd); });
    }
    if (view === 'list') {
      const q = $('#lq');
      if (q) q.addEventListener('input', () => {
        const s = q.value.trim().toLowerCase();
        U.$$('#cbody tr').forEach((tr) => { tr.style.display = (!s || tr.dataset.n.includes(s) || tr.dataset.c.includes(s)) ? '' : 'none'; });
      });
    }
    if (view === 'settings') {
      const lg = $('#s-logo');
      if (lg) lg.addEventListener('change', () => {
        const f = lg.files[0]; if (!f) return;
        const fr = new FileReader();
        fr.onload = () => { S().logo = String(fr.result); db.save(); U.toast('تم تحديث اللوجو', 'good'); render(); };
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
    if (view === 'verify') {
      const q = $('#vq');
      if (q) q.addEventListener('keydown', (e) => { if (e.key === 'Enter') doVerify(q.value); });
    }
  }

  document.addEventListener('click', async (e) => {
    const goBtn = e.target.closest('[data-go]');
    if (goBtn) { go(goBtn.dataset.go); return; }
    const tp = e.target.closest('[data-tpl]');
    if (tp) { S().tpl = tp.dataset.tpl; db.save(); render(); return; }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act, id = btn.dataset.id;
    if (act === 'issue') { issue(); return; }
    if (act === 'issue-bulk') { issueBulk(); return; }
    if (act === 'preview') { showCert(certs().find((c) => c.id === id)); return; }
    if (act === 'print') { printCert(certs().find((c) => c.id === id)); return; }
    if (act === 'del') {
      if (!(await U.confirm('حذف الشهادة؟ لن يعمل كودها بعد ذلك.', { ok: 'حذف' }))) return;
      db.get().certs = certs().filter((c) => c.id !== id); db.save(); render(); return;
    }
    if (act === 'do-verify') { doVerify(($('#vq') || {}).value); return; }
    if (act === 'scan') {
      const box = $('#vres');
      box.innerHTML = '<div class="scan-frame"><video id="scan-video" playsinline muted></video></div>';
      const video = $('#scan-video');
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
      catch (err) { box.innerHTML = '<div class="empty">تعذر فتح الكاميرا</div>'; return; }
      video.srcObject = stream; await video.play();
      const stop = () => stream.getTracks().forEach((t) => t.stop());
      if ('BarcodeDetector' in window) {
        const det = new window.BarcodeDetector({ formats: ['qr_code'] });
        const loop = async () => {
          try { const c = await det.detect(video); if (c && c.length) { stop(); doVerify(c[0].rawValue); return; } } catch (err) {}
          setTimeout(loop, 350);
        };
        loop();
      } else if (window.ZXing && window.ZXing.BrowserQRCodeReader) {
        const reader = new window.ZXing.BrowserQRCodeReader();
        reader.decodeFromVideoDevice(null, video, (res) => { if (res) { stop(); reader.reset(); doVerify(res.getText()); } }).catch(() => {});
      } else { box.innerHTML = '<div class="empty">المتصفح لا يدعم قراءة QR</div>'; stop(); }
      return;
    }
    if (act === 'export') {
      const rows = [['الكود', 'الاسم', 'الدورة', 'الساعات', 'التاريخ', 'رابط التحقق']];
      certs().forEach((c) => rows.push([c.code, c.name, c.course, c.hours, c.date, verifyUrl(c)]));
      U.csv(rows, 'certificates.csv'); return;
    }
    if (act === 'backup') { U.download('certificates-' + U.todayISO() + '.json', db.exportJSON(), 'application/json'); return; }
    if (act === 'save-settings') {
      const st = S();
      st.issuer = $('#s-issuer').value.trim() || st.issuer; st.signer = $('#s-signer').value.trim();
      st.phone = $('#s-phone').value.trim(); st.prefix = $('#s-prefix').value.trim() || 'CERT';
      st.baseUrl = $('#s-base').value.trim();
      db.save(); U.toast('تم الحفظ', 'good'); go('dashboard'); return;
    }
  });

  buildNav();
  go('dashboard');
  U.registerSW('sw.js');
  if (CFG.piAppId && window.PiBridge) PiBridge.init(CFG).then(() => PiBridge.badge($('#piBadge')));
})();
