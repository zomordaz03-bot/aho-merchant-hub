# AHO Partner

تطبيق موبايل لإدارة متاجر **AHO — All Home Orders**، مبني بـ React وTypeScript ومغلّف كتطبيق أصلي عبر Capacitor.

- **Android package:** `com.ahoeg.merchant`
- **iOS bundle:** `com.ahoeg.merchant`
- **آخر حزمة Android:** 1.0.13 (Build 14)، نسخة اختبار Android؛ ليست حزمة App Store.
- **مستودع التسليم:** https://github.com/zomordaz03-bot/aho-merchant-hub
- **تسليم iPhone المحدّث:** [IOS_HANDOFF_AR.md](IOS_HANDOFF_AR.md) — 16 ديسمبر 2026.
- **الموقع الرسمي:** https://aho-merchant-app.aho-server.online

## التحديثات الحالية

- تحديد موقع المحل بالـ GPS واختيار دبوس من الخريطة بدل إدخال الإحداثيات.
- رفع صورة تسليم الطلب مع `orderId`، وتأكيد الاستلام بكود عندما يعلن الخادم دعمه.
- الأقسام والمنتجات وتوفر الأصناف وفتح/إغلاق المتجر، والعقود المطبوعة عبر خدمات أهو الرسمية.
- فتح تسجيل الدخول مباشرة، واستعادة جلسة التاجر إلى الرئيسية؛ دون ترحيب أو قفل بصمة/Face ID.
- خرائط Google Maps مع OpenStreetMap بديلًا، وشريط سفلي أزرق وشعار AHO Partner.
- تنزيل عقد التعاون، واختيار عدة صور وضغطها وتجميعها في PDF واحد قبل الرفع؛ فشل تحديث السجل لا يلغي نجاح الرفع.
- طلب سحب في المحفظة مع تحقق المبلغ؛ قبول الطلب وظهوره للأدمن يعتمد على الخادم ولا يُعد مؤكدًا.
- دعم حصري: اتصال وواتساب `01114300074` وبريد `support@aho-eg.com`، دون رابط صفحة تواصل.
- تحديث الاعتماديات الأمنية وملف `bun.lock`؛ نجح 177 اختبارًا وفحص TypeScript في 16 ديسمبر 2026.
- الحالة الموحدة للخادم: [الملف الموحد v6](docs/AHO-Backend-Unified-Requirements-2026-12-16-v6.md).

كود iOS الأصلي وملف IPA غير موجودين؛ يُنشئهما المبرمج على Mac. الإشعارات في الخلفية واختبارات الأجهزة وقبول المتجر ليست مؤكدة بمجرد تسليم الكود.

## المعمارية

```text
┌──────────────────────────────────────────────┐
│  AHO Merchant app (Capacitor / React)        │
│  • TanStack Router screens (src/routes/)     │
│  • Bundled UI from dist/client               │
│  • Secure storage, orders polling, native    │
│    camera and share                          │
└──────────────────────┬───────────────────────┘
                       │ HTTPS · Bearer token
                       ▼
          ┌────────────────────────────┐
          │   AHO backend (REST API)    │
          └────────────────────────────┘
```

## الإعداد

```sh
bun install --frozen-lockfile
bun run dev
```

الإعدادات العامة في `src/config/app.ts` و`capacitor.config.ts`. لا تُضمّن `.env` أو مفاتيح توقيع أو كلمات مرور في التسليم. إعداد Google Maps العام موضح في دليل iOS مع قيود أصول التطبيقات الأصلية، ولا يحتاج تطبيق التاجر إلى جلسة دخول ثانية.

## التشغيل

| الأمر | الغرض |
| --- | --- |
| `bun run dev` | تشغيل الواجهة محليًا للتطوير |
| `bun run test` | تشغيل الاختبارات |
| `bun run build` | تجهيز ملفات التطبيق في `dist/client` |
| `bunx cap sync android` | نقل الملفات لمشروع Android |
| `cd android && ./gradlew assembleDebug` | بناء APK للتجربة |
| `cd android && ./gradlew bundleRelease` | بناء AAB للنشر على Google Play |
| `bunx cap sync ios` | نقل الملفات لمشروع iOS (على macOS) |

## بنية المستودع

| ملف | الغرض |
| --- | --- |
| `src/routes/` | شاشات التطبيق |
| `src/components/` | المكونات المشتركة |
| `src/lib/` | الاتصال بالخادم والجلسات والتخزين |
| `src/config/app.ts` | إعدادات التطبيق والإصدار |
| `capacitor.config.ts` | إعدادات الغلاف الأصلي |
| `android/` | مشروع Android |
| `native-config/ios/` | إعدادات iOS الأصلية |
| `public/contracts/` | عقد التعاون القابل للطباعة |
| `docs/` | متطلبات الخادم ومستندات العقود |
| `IOS_HANDOFF_AR.md` | تجهيز وبناء نسخة iPhone |
| `GUIDE_AR.md` | خطوات التجهيز والرفع على المتاجر |
| `REVIEW_NOTES.md` | ملاحظات فريق مراجعة المتاجر |

## اتفاقيات العمل

- مدير الحزم المعتمد هو Bun وملف `bun.lock` فقط؛ لا تُنشئ `package-lock.json`.
- جلسة التاجر تُحفظ في التخزين الآمن للجهاز، وطلبات الخادم تستخدم Bearer بدون cookies.
- الشاشات تُحمَّل من داخل التطبيق، وليس من رابط ويب بعيد.
- كل البيانات تأتي من الخادم؛ لا توجد بيانات تجريبية داخل النسخة.
- زيادة `versionName` و`versionCode` في `android/app/build.gradle` مع كل إصدار جديد.
- مفاتيح التوقيع وكلمات السر وبيانات حسابات المراجعة لا تُرفع للمستودع، وتُمرَّر عبر `AHO_MERCHANT_SIGNING_PROPERTIES` و`AHO_MERCHANT_KEYSTORE_FILE`.
- لا يُعتمد إصدار عام قبل تجربة الدخول والطلبات والرجوع ورفع الملفات على أجهزة Android وiPhone حقيقية.

---

© AHO — All Home Orders. جميع الحقوق محفوظة. كود خاص وغير مرخّص للاستخدام الخارجي.
