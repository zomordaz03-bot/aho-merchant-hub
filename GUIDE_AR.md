# دليل تجهيز ورفع تطبيق «أهو للتجار» — خطوة بخطوة

## 0) المطلوب على جهازك
- Node.js 20+ و Git.
- أندرويد: Android Studio (أي جهاز).
- آيفون: جهاز Mac عليه Xcode 16+، وحساب Apple Developer (99$ سنويًا).
- حساب Google Play Console (25$ مرة واحدة).

## 1) انشر التطبيق من Lovable
اضغط Publish. خد الرابط (مثلاً https://aho-merchant.lovable.app) وحطه في `capacitor.config.ts` مكان `https://YOUR-APP.lovable.app`.
> كل تعديل بتعمله بعد كده في Lovable + Publish بيوصل للتطبيق من غير ما ترفع نسخة جديدة.

## 2) نزّل الكود وجهّز المنصات
من Lovable: GitHub → Export، وبعدين:
```
git clone <repo> && cd <repo>
npm install
npx cap add android
npx cap add ios        # على الماك فقط
```

## 3) الأيقونة وشاشة البداية
الأيقونة موجودة في `resources/icon.png` (1024×1024). شغّل:
```
npx @capacitor/assets generate --iconBackgroundColor "#ffffff" --splashBackgroundColor "#1c1a17"
```

## 4) الأذونات (مهم جدًا لعدم الرفض)
**iOS – ملف `ios/App/App/Info.plist`** أضف:
```
<key>NSCameraUsageDescription</key><string>نستخدم الكاميرا لمسح باركود المنتجات وتصويرها عند إضافتها.</string>
<key>NSFaceIDUsageDescription</key><string>لقفل التطبيق وفتحه بأمان باستخدام Face ID.</string>
<key>NSPhotoLibraryUsageDescription</key><string>لاختيار صور المنتجات من معرض الصور.</string>
```
وفي Xcode → Signing & Capabilities أضف: Push Notifications و Background Modes ← Remote notifications.

**Android – `android/app/src/main/AndroidManifest.xml`**: الأذونات بتتضاف تلقائيًا من الإضافات (CAMERA, POST_NOTIFICATIONS, USE_BIOMETRIC). متضيفش أذونات زيادة.

## 5) الإشعارات (Firebase)
1. firebase.google.com → مشروع جديد → أضف تطبيق Android بـ `com.ahoeg.merchant` ونزّل `google-services.json` في `android/app/`.
2. أضف تطبيق iOS بنفس الـ ID ونزّل `GoogleService-Info.plist` وحطه في Xcode داخل App.
3. في Apple Developer اعمل APNs Key (.p8) وارفعه في Firebase → Project Settings → Cloud Messaging.
4. صوت الطلب الجديد: حط ملف `new_order.wav` في `android/app/src/main/res/raw/` وفي مشروع iOS (`new_order.caf`).
5. **السيرفر بتاعك** محتاج endpoint:
   `POST https://www.aho-eg.com/api/store/device-tokens` بجسم `{ "token": "...", "platform": "android|ios" }` (بكوكي جلسة التاجر). خزّن التوكن مع المحل.
   ولما ييجي طلب جديد ابعت من السيرفر عبر FCM:
   `{ "notification": {"title":"طلب جديد #1042","body":"..."}, "data": {"orderId":"1042"}, "android":{"notification":{"channel_id":"orders","sound":"new_order"}}, "apns":{"payload":{"aps":{"sound":"new_order.caf","badge":1}}} }`
   (تقدر تغيّر الرابط من `src/config/app.ts`).

## 6) بناء أندرويد
```
npm run build && npx cap sync android && npx cap open android
```
Android Studio → Build → Generate Signed Bundle → **AAB** → اعمل Keystore جديد (**احتفظ بيه وبالباسورد للأبد**). للتجربة على موبايلك: Build → Build APK.

## 7) بناء iOS
```
npm run build && npx cap sync ios && npx cap open ios
```
Xcode → اختار Team → Product → Archive → Distribute → App Store Connect.

## 8) قائمة مراجعة قبل الرفع ✅
- [ ] حساب تجريبي شغال (الرقم والباسورد) في خانة Demo/Sign-in في الكونسول — **مش جوه التطبيق**.
- [ ] الصق محتوى `REVIEW_NOTES.md` في خانة ملاحظات المراجع.
- [ ] رابط سياسة الخصوصية: `https://<رابطك>/privacy` — ورابط حذف الحساب: نفس الصفحة.
- [ ] Google Data Safety: بنجمع رقم الهاتف، معرفات الجهاز (للإشعارات)، صور (اختياري). لا مشاركة مع طرف ثالث. البيانات مشفّرة أثناء النقل. يمكن طلب الحذف.
- [ ] Apple App Privacy: Contact Info (Phone) + Identifiers (Device ID) + User Content (Photos) — مرتبطة بالمستخدم، ولا تُستخدم للتتبع.
- [ ] التصنيف العمري: 4+ (أبل) / Everyone (جوجل).
- [ ] صور الشاشة: آيفون 6.7" (1290×2796) و 6.5" (1242×2688)، أندرويد 1080×1920 على الأقل (2–8 صور).
- [ ] الفئة: Business. وأيقونة المتجر 512×512 لجوجل.
- [ ] جرّبت: الإشعار يوصل، البصمة، الباركود، زر الرجوع، بدون إنترنت، حذف الحساب.

## نصايح لتفادي الرفض
- لو أبل قالت 4.2 (Minimum functionality): رد عليهم إن التطبيق فيه إشعارات أصلية، صندوق إشعارات، بصمة، ماسح باركود، وحذف حساب.
- لازم البورتال يكون شغال ومفيهوش صفحات "قريبًا".
