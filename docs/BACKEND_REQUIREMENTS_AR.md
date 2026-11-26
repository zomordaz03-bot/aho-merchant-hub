# متطلبات الباك اند — تطبيق أهو للتجار (AHO Merchant)

الملف ده موجّه لمبرمج السيرفر. التطبيق جاهز من ناحيته، والبنود دي لازم تتنفذ على السيرفر عشان كل الميزات تشتغل بأمان.

## قواعد عامة لكل المسارات
- كل مسارات `/store/*` تشتغل بـ `Authorization: Bearer <accessToken>` فقط، والسيرفر يحدد التاجر من التوكن — **ممنوع** الاعتماد على أي `storeId` جاي من التطبيق.
- **عزل التجار:** أي `id` (منتج، طلب، كوبون، كومبو، شكوى، تقييم) لازم يتأكد إنه تبع نفس التاجر؛ غير كده يرجع `404` (مش `403`) عشان مايكشفش وجود البيانات.
- الرد الناجح يكون JSON سليم بـ `2xx` (أو `204` بدون body). الفشل يرجع `4xx/5xx` مع `{ "success": false, "message": "..." }`. **ممنوع** ترجيع `200` مع `success:false`.
- مسارات القوائم (`/store/orders`, `/store/products`, `/store/coupons`, `/store/combos`, `/store/reviews`, `/store/complaints`, `/store/announcements`) ترجع **مصفوفة** (أو `{ data: [...] }`).
- `/store/wallet` يرجع `{ balance, pending, nextPayoutAt, payouts: [] }` بأرقام حقيقية.
- `401` = التوكن انتهى (التطبيق يجرب refresh)، `403` = الصلاحية اتسحبت (التطبيق يمسح البيانات المعروضة).
- Rate limiting على `/auth/login` و `/auth/forgot-password` و `/auth/reset-password`.

## 1) المصادقة
| المسار | المطلوب |
|---|---|
| `POST /auth/login` | `{ phone, password }` → `{ accessToken, refreshToken, expiresIn, user }` |
| `POST /auth/refresh` | تدوير refresh token (القديم يبطل فورًا) |
| `POST /auth/logout` | **يبطل فعليًا** الـ refresh token وتوكنات الجهاز على السيرفر (مش مجرد `200`) |
| `POST /auth/forgot-password` / `reset-password` | كود مؤقت محدود المحاولات |

## 2) حذف الحساب (أولوية عالية)
- `POST /store/account-deletion` — بـ Bearer + إعادة إدخال كلمة المرور على السيرفر. يرجع `{ ticket, status, scheduledAt }`.
- `POST /store/account-deletion/cancel` — بـ Bearer + الـ ticket.
- **لازم يتقفل** مسار الحذف القديم اللي بيعتمد على رقم التليفون بس بدون مصادقة (حاليًا المسارات الجديدة بترجع `404`).

## 3) الأقسام (ميزة جديدة)
- `GET /store/profile` يرجع حقل `categories: string[]`.
- `PATCH /store/profile` يقبل `{ categories: string[] }` ويحفظها بالترتيب.
  - كل قسم 2–40 حرف، بدون تكرار (case-insensitive)، حد أقصى معقول (مثلًا 50 قسم).
- المنتج فيه حقل `category: string`؛ ياريت السيرفر يرفض قسم مش موجود في القائمة أو يضيفه تلقائيًا.
- الأقسام والمنتجات تظهر متجمعة بنفس الترتيب في تطبيق العميل.

## 4) المنتجات
- `GET/POST /store/products`, `PATCH/DELETE /store/products/:id`
- `PATCH` يقبل: `isAvailable`, `availableAt`, `badges`, `category`, والسعر والاسم والصورة.
- `PUT /store/products/sort` بـ `{ ids: [] }` — يتحقق إن كل الـ ids تبع التاجر.
- `POST /store/uploads` — يتحقق من نوع الصورة وحجمها على السيرفر، ويرفع لـ Cloudinary بتوقيع سيرفر (**ولازم تدوير مفتاح Cloudinary القديم**).

## 5) العروض والخصومات والكوبونات
- `GET/POST /store/coupons`, `PATCH /store/coupons/:id` (`{active}`), `DELETE /store/coupons/:id`
  - أنواع: `percent` (1–90%)، `free_delivery`، `bogo`.
  - حقول: `code` (فريد لكل تاجر)، `startsAt`, `endsAt`, `productId` اختياري، حد أدنى للطلب، حد استخدام.
  - **حساب الخصم يتم على السيرفر وقت الطلب** — مش في التطبيق.
- `GET/POST /store/combos`, `DELETE /store/combos/:id` — `{ name, productIds[], price }`، السعر أقل من مجموع المنتجات.

## 6) الطلبات
- `GET /store/orders` (يستخدم للتنبيهات كل شوية — لازم يكون سريع).
- `POST /store/orders/:id/accept` (`prepMinutes`)، `/reject` (`reason`)، `/ready`، `/handover` (`photoUrl`)، `/modify` (`changes`)، `/messages` (`text` ≤ 500).
- انتقالات الحالة تتفحص على السيرفر (مثلًا مينفعش ready قبل accept).

## 7) باقي المسارات
- `PUT /store/hours` — مواعيد العمل.
- `PATCH /store/profile` — `pausedUntil` (إيقاف مؤقت).
- `POST /store/reviews/:id/reply`، `PATCH /store/complaints/:id` (`status`, `reply`).
- `GET /store/announcements`.

## 8) الإشعارات (Push)
- `POST /store/device-tokens` — `{ token, platform }`، مربوط بالتاجر، ويتمسح عند logout أو حذف الحساب.
- إرسال FCM عند طلب جديد بقناة `orders` وبدون بيانات شخصية للعميل في نص الإشعار.

## 9) روابط وأمان عام
- رابط التحديث (`updateUrl`) يكون HTTPS على `play.google.com` أو `apps.apple.com` أو `aho-eg.com` فقط.
- رابط مشاركة المحل يرجع في `profile` (`shareUrl`/`slug`).
- CORS مقفول على دومينات أهو الرسمية + `https://localhost` (تطبيق الموبايل).

## Checklist للتسليم
- [ ] عزل بيانات التجار على كل المسارات
- [ ] مسارات حذف الحساب الجديدة + قفل القديم
- [ ] حفظ `categories` في البروفايل
- [ ] الكوبونات والكومبو بحساب الخصم على السيرفر
- [ ] logout يبطل التوكنات فعليًا
- [ ] تدوير مفتاح Cloudinary
- [ ] تسجيل توكن الجهاز وإرسال إشعار الطلب الجديد
