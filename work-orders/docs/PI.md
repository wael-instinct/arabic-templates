# نسخة Pi — أمر شغل / Pi build

التطبيق جاهز للعمل داخل Pi Browser بدون أي تعديل في الكود الأساسي.

1. سجّل التطبيق في Pi Developer Portal وخذ **App ID**.
2. افتح `config.js` وضع القيمة:
   ```js
   piAppId: 'YOUR_PI_APP_ID',
   piSandbox: true   // اجعلها false عند النشر النهائي
   ```
3. ارفع نفس المجلد على استضافة تدعم HTTPS (مطلوب لـPi).
4. افتح الرابط داخل Pi Browser: يظهر زر/شريحة Pi ويمكن تسجيل الدخول بحساب Pi.
5. الوظائف كلها تعمل بدون Pi — الدخول بـPi إضافة اختيارية فقط.

## ملاحظات
- مدفوعات Pi تحتاج سيرفرًا لاعتماد الدفعة (approve/complete) — التطبيق لا يعتمد عليها في وظائفه.
- لا يوجد أي اتصال خارجي إلا تحميل Pi SDK الرسمي عند تفعيل `piAppId` وداخل Pi Browser فقط.
- الشعار والألوان يمكن تغييرها من `assets/base.css`.

## English
Set `piAppId` in `config.js`, host over HTTPS, open inside Pi Browser. Everything works without Pi; sign-in is optional. Pi payments would require your own approval backend.
