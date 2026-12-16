# AHO Partner — الملف الموحد لمتطلبات الباك إند (الإصدار v4 — 15 ديسمبر 2026)

هذا الملف يجمع **المتبقي فقط** والمطلوب تنفيذه على سيرفر الباك إند الرئيسي (`www.aho-eg.com`) ولوحة تحكم الأدمن بدون تكرار، بما يشمل:
1. ربط **Google Routes API v2** من جهة الباك إند لمسارات التوصيل وتتبع المندوب.
2. ربط **طلبات سحب محفظة التاجر** بلوحة تحكم الأدمن.
3. البنود المفتوحة المتبقية من الإصدار v3.

---

## 1) خدمة مسارات وخرائط Google على سيرفر الباك إند (Google Routes API v2)

تطبيق التاجر (`AHO Partner`) يعتمد الآن على **Google Maps مباشرة** مع بديل **OpenStreetMap تلقائي** عند تعذر التحميل، ويعرض خط سير المندوب والمسافة وزمن الوصول المتوقع (ETA).
لتوحيد الحسابات على السيرفر الرئيسي وحماية مفتاح Google في تطبيقات أندرويد وآيفون والويب (ومنع تلاعب العميل بالتكلفة/المسافة):

### أ) إعداد المفتاح على السيرفر
- تخزين مفتاح خادم مخصص في متغيرات البيئة باسم `GOOGLE_MAPS_API_KEY` (مقيّد على **Routes API** و**Geocoding API** فقط، ومقيّد بـ **IP السيرفر** أو `None` — لا يُستخدم تقييد HTTP Referrer لمفتاح السيرفر).
- يُمنع إرسال مفتاح السيرفر إلى التطبيق أو المتصفح نهائياً.

### ب) نقطة حساب المسار المحمية: `POST /store/maps/route` (اختياري موحّد) + تطوير `GET /store/orders/:id/tracking`
- **المصادقة:** `Authorization: Bearer <token>` فقط (مرفوض بدون جلسة تاجر صالحة — لا يُفتح كـ Proxy عام).
- **الاستدعاء الداخلي لـ Google Routes API v2:**
  - `POST https://routes.googleapis.com/directions/v2:computeRoutes`
  - الترويسات:
    - `Content-Type: application/json`
    - `X-Goog-Api-Key: <GOOGLE_MAPS_API_KEY>`
    - `X-Goog-FieldMask: routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline`
  - الجسم:
    ```json
    {
      "origin": { "location": { "latLng": { "latitude": 31.0409, "longitude": 31.3785 } } },
      "destination": { "location": { "latLng": { "latitude": 31.0451, "longitude": 31.3822 } } },
      "travelMode": "DRIVE",
      "routingPreference": "TRAFFIC_AWARE"
    }
    ```
- **الاستجابة المطلوبة من `GET /store/orders/:id/tracking`:**
  ```json
  {
    "rider": { "_id": "...", "name": "...", "phone": "...", "vehicle": "..." },
    "location": { "lat": 31.0409, "lng": 31.3785 },
    "destination": { "lat": 31.0451, "lng": 31.3822 },
    "distanceMeters": 1450,
    "etaMinutes": 6,
    "encodedPolyline": "....",
    "status": "on_the_way"
  }
  ```
  - `destination`: إحداثيات المحل أثناء توجه المندوب للاستلام (`ready` / `arriving_pickup`)، وإحداثيات العميل بعد الاستلام (`picked_up` / `on_the_way`).
- **ترشيد التكلفة (مهم جداً):**
  - كاش على السيرفر لمدة **30 ثانية** (مع تقريب الإحداثيات إلى 4 أرقام عشرية ≈ 11 متراً) لمنع تكرار استدعاء Google مع كل تحديث تتبع.
  - في حال فشل Google أو نفاد الحصة: إرجاع موقع المندوب و`destination` بدون كسر الاستجابة، والتطبيق يعرض الخريطة تلقائياً بدون توقف.

---

## 2) طلبات سحب محفظة التاجر + لوحة تحكم الأدمن

واجهة التاجر في `app.wallet.tsx` جاهزة بالكامل وترسل الطلبات إلى المسار التالي (حالياً يرجع `404` على السيرفر):

### أ) مسار إنشاء طلب السحب: `POST /store/wallet/withdrawals`
- **المصادقة:** `Authorization: Bearer <token>` (حساب تاجر فقط — مربوط بـ `storeId` من التوكن).
- **Payload المُرسل من التطبيق:**
  ```json
  {
    "amount": 485,
    "method": "vodafone_cash",
    "account": "01012345678"
  }
  ```
  - قيم `method` المعتمدة: `"vodafone_cash"` | `"instapay"` | `"bank"`.
- **منطق السيرفر المطلوب (معاملة ذرية Transaction):**
  1. التحقق من أن `amount > 0` وأنه ضمن `availableBalance` الفعلي للمتجر.
  2. التحقق من صحة `method` وعدم فراغ `account`.
  3. خصم `amount` من `availableBalance` ونقله إلى `pendingBalance`.
  4. إنشاء سجل سحب بحالة `"pending"` وإرجاعه في استجابة `GET /store/wallet` (أو قائمة التحويلات) بالحالات: `"pending"` (قيد المراجعة) / `"completed"` (اتحوّل) / `"rejected"` (مرفوض مع السبب).

### ب) قسم طلبات السحب في لوحة تحكم الأدمن
- عرض قائمة طلبات السحب المعلّقة (`pending`) والتاريخية مع التفاصيل الكاملة:
  - اسم المتجر، رقم هاتف التاجر، المبلغ المطلوب، الرصيد المتاح الحالي، طريقة التحويل (`فودافون كاش` / `إنستا باي` / `تحويل بنكي`)، رقم المحفظة أو الـ IBAN، وتاريخ/وقت الطلب.
- إجراءات الأدمن (محمية بصلاحية `admin` فقط مع سجل تدقيق Audit Log):
  1. **اعتماد وتحويل (Approve & Mark Transferred):** تحويل الحالة إلى `"completed"`، خصم المبلغ نهائياً من `pendingBalance`، وتسجيل مرجع التحويل وتاريخ التنفيذ.
  2. **رفض الطلب (Reject):** إلزام الأدمن بكتابة **سبب الرفض**، تحويل الحالة إلى `"rejected"`، وإرجاع المبلغ تلقائياً من `pendingBalance` إلى `availableBalance` للمتجر.

---

## 3) البنود المفتوحة المتبقية من v3 (مطلوبة قبل النشر العام)

| الأولوية | البند | المطلوب تحديداً على الباك إند |
|---|---|---|
| **حرجة (أمن)** | عزل بيانات التجار (IDOR) | فرض التحقق من ملكية `storeId` المستخرج من الـ Bearer في كل مسارات `/store/*` (الطلبات، المنتجات، الأقسام، العقود، المحفظة، الصور) وتشغيل فحص `scripts/security/check_merchant_isolation.py` بدون أي تسريب. |
| **حرجة (أمن)** | إغلاق حذف الحساب غير الموثّق | إغلاق أو تعطيل `/api/public/account-deletion` الذي يقبل رقم الهاتف بدون Bearer؛ التطبيق يعتمد حصرياً على `POST /store/account-deletion` بـ Bearer وتأكيد كلمة المرور. |
| **عالية** | تتبع GPS الحي من AHO Driver | استقبال تحديثات موقع المندوب الحية من تطبيق `AHO Driver` وحفظ آخر إحداثيات وإرجاعها في `GET /store/orders/:id/tracking`. |
| **عالية** | إشعارات Push الحقيقية (FCM / APNs) | إرسال إشعارات فعلية عبر Firebase عند: طلب جديد، تعيين مندوب، استلام المندوب، وتوصيل الطلب (بعد توثيق رموز Android وiOS). |
| **عالية** | لوحة اعتماد العقود المطبوعة | عرض العقود المرفوعة عبر `/store/contracts` في لوحة الأدمن مع معاينة الملف وزر «اعتماد» / «رفض مع السبب» وتحديث الحالة الظاهرة للتاجر. |
| **عالية** | App Links وUniversal Links | تحديث `/.well-known/assetlinks.json` ببصمة **SHA-256 لـ Play App Signing** من Google Play Console (وليس مفتاح الرفع)، وتجهيز `apple-app-site-association` للآيفون لفتح روابط المتجر مباشرة داخل التطبيق. |
| **متوسطة** | خدمة OTP عبر Resend | تفعيل مسار `POST /api/auth/send-otp` وربط `RESEND_API_KEY` بعد تدوير المفاتيح المكشوفة سابقاً. |
| **متوسطة** | تنظيف البيانات التجريبية | حذف طلبي الاختبار (`Big Mac`) ومراجعة عناوين فروع الجمالية، وتدوير أي مفاتيح API قديمة (Cloudinary / Resend / Twilio). |