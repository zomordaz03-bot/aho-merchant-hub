# دليل تجهيز ورفع AHO Partner

## المصدر المعتمد
https://github.com/zomordaz03-bot/aho-merchant-hub

آخر Android مبني: 1.0.13 / Build 14 (اختبار). إصدار الواجهة 1.0.13 أيضًا؛ لا يوجد IPA أو مشروع iOS في التسليم. تحديث المصدر: 16 ديسمبر 2026، ونجح 177 اختبارًا وفحص TypeScript.

تسجيل الدخول بجوجل وأبل ملغى نهائيًا ولا يُضاف لأي نسخة.

## التجهيز
- Node.js 22 أو أحدث وBun وفق `packageManager` في `package.json` وGit.
- Android Studio لبناء Android، وMac مع Xcode 26 أو أحدث لبناء iOS.
- حساب نشر للمتجر المقصود وصلاحيات التوقيع، خارج المستودع.

```sh
git clone https://github.com/zomordaz03-bot/aho-merchant-hub.git
cd aho-merchant-hub
bun install --frozen-lockfile
bun run test --maxWorkers=2
bun run build
```

Google Maps أساسي وOpenStreetMap بديل تلقائي. إعدادات المتصفح العامة هي `VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY` و`VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID`. المفتاح المُدار مقيّد لمواقع Lovable؛ لا تعتبر ربطه إثبات عمله داخل Android/iOS. اختبر الأصل الفعلي على الجهاز واتفق على إعداد ملائم مع فريق الخرائط، دون تضمين مفتاح خادم أو توسيع قيوده. راجع دليل الآيفون وU53 لحساب المسارات على الخادم.

الشاشات محلية من `dist/client`؛ تأكد من وجود `index.html` وassets والعقد القابل للطباعة. لا تضف عنوان خادم بعيد إلى Capacitor ولا تضمّن ملفات الخادم داخل التطبيق.

## Android
```sh
bunx cap sync android
bunx cap open android
```

لـGoogle Play استخدم Release AAB موقّعًا بمفتاح الرفع المعتمد، لا APK ولا مفتاحًا جديدًا عشوائيًا. المفاتيح وكلمات السر خارج المصدر، ويمكن تمرير إعداداتها عبر `AHO_MERCHANT_SIGNING_PROPERTIES` و`AHO_MERCHANT_KEYSTORE_FILE`. راجع رقم إصدار ورقم بناء جديدين قبل بناء حزمة جديدة.

## iPhone
المرجع الكامل: [IOS_HANDOFF_AR.md](IOS_HANDOFF_AR.md).

```sh
bunx cap add ios
bunx cap sync ios
bunx cap open ios
```

نفّذ `cap add ios` فقط إذا لم يكن مجلد iOS موجودًا. اضبط Team والتوقيع ورقم بناء غير مستخدم في Xcode، ثم Archive وApp Store Connect وTestFlight. المستودع لا يحتوي على IPA جاهز.

## الأذونات والإشعارات
- اطلب الموقع أثناء الاستخدام لتحديد المحل، والكاميرا لإثبات التسليم والباركود؛ راجع أوصاف Info.plist ودعم WKWebView في دليل iPhone. قفل البصمة وFace ID ملغى ولا يُعاد تفعيله.
- لا تطلب الميكروفون أو الموقع في الخلفية أو وصولًا واسعًا للصور دون حاجة فعلية.
- ملفات Firebase موجودة للأندرويد والآيفون؛ لا تنشئ مشروعًا جديدًا دون تنسيق مع الفريق.
- `pushEnabled` يبقى `false` حتى التحقق من الإرسال والجهاز الحقيقي. توكن APNs ليس تلقائيًا توكن FCM؛ ملف Firebase وحده لا يكفي.

## قبل المراجعة
- حساب مراجعة صالح يُسلّم بشكل آمن في بيانات مراجعة المتجر، وليس في المستودع.
- لقطات فعلية من التطبيق ووصف للميزات المتاحة فقط، لا صور تسويقية بدل الشاشات.
- اختبار الدخول واستعادة الجلسة وتفاصيل الطلب والرجوع والتوفر والموقع ورفع الملفات وانقطاع الشبكة وحذف الحساب على حساب مخصص.
- مراجعة Privacy Manifest وApp Privacy وData Safety وفق جمع البيانات ومشاركتها الفعليين، دون افتراضات جاهزة.
- سياسة الخصوصية: https://www.aho-eg.com/privacy/merchant — تحقق من عملها ومطابقتها للنسخة.
- الأيقونة الأصلية: `resources/icon.png`؛ جهّز أحجام المتجر المطلوبة دون شفافية لأيقونة Apple.
- لا تعلن إشعارات الخلفية أو اكتمال ميزات الخادم قبل اختبارها فعليًا.

حالة الخادم والمتبقي دون تكرار:
[الملف الموحد v6](docs/AHO-Backend-Unified-Requirements-2026-12-16-v6.md).
