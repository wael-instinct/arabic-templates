# التركيب — فاتورة

## 1) أسهل طريقة (بدون أي إعداد)
- فك الضغط، افتح `index.html` بالمتصفح. كل شيء يعمل.
- ملاحظة: بعض المتصفحات تمنع الـService Worker وملفات PWA على `file://`، لذلك يُفضّل استضافة.

## 2) استضافة مجانية (GitHub Pages)
1. أنشئ مستودعًا جديدًا وارفع كل ملفات المجلد.
2. Settings → Pages → Branch: main / root → Save.
3. افتح `https://<user>.github.io/<repo>/`.

## 3) Netlify / Vercel / Cloudflare Pages
- اسحب المجلد إلى Netlify Drop، أو اربط المستودع، بدون أي أمر بناء (Build command: فارغ، Publish directory: `/`).

## 4) استضافة cPanel عادية
- ارفع محتويات المجلد إلى `public_html` أو مجلد فرعي عبر File Manager.

## 5) بعد التركيب
1. افتح شاشة «الإعدادات» وأدخل بياناتك (الاسم، الهاتف، العملة، اللوجو…).
2. اضغط «إعادة بيانات العرض» إن أردت البدء ببيانات نظيفة (احذر: يمسح البيانات الحالية).
3. اعمل «نسخة احتياطية» بعد إدخال بياناتك.

## التحديثات
- استبدل الملفات الجديدة مع الاحتفاظ بنسخة احتياطية من البيانات (الملفات لا تحتوي بياناتك؛ البيانات في المتصفح).
- غيّر رقم `CACHE` في `sw.js` عند التحديث لإجبار المتصفح على تحميل النسخة الجديدة.

---

# Install — Arabic Invoice & Quote
1. Unzip and open `index.html`, or host the folder on any static host.
2. GitHub Pages: upload the folder, Settings → Pages → main / root.
3. Netlify/Vercel/Cloudflare Pages: drag the folder (no build step).
4. cPanel: upload the contents to `public_html`.
5. Open Settings, enter your business details, then take a backup.
