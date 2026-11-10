# App Review Notes — AHO Merchant (أهو للتجار)

AHO Merchant is the companion app for restaurants, groceries and pharmacies selling on the AHO delivery platform (aho-eg.com, Dakahlia, Egypt).

## Demo account
Phone and password are provided in the "App Review Information / Sign-in required" section of the store console.

## How to test
1. Launch → splash → 3 onboarding slides → "تسجيل الدخول" (Sign in).
2. Sign in with the demo phone + password on the store login form.
3. Bottom tabs: Orders, Products, Home (dashboard), Notifications (native inbox), Settings.
4. Products → scan icon: native barcode scanner (camera permission requested only here).
5. Settings: language AR/EN, push notifications, alert sound, Face ID / fingerprint lock, privacy policy, terms, support, version, log out, Delete account.
6. Delete account: Settings → حذف الحساب → Confirm. Account and data are deleted within 7 days.

## Native features
Push notifications for new orders (FCM/APNs) with custom sound and badge, notification inbox with deep links to orders, biometric lock, haptics, native share, barcode scanning, offline screen with retry, pull to refresh, Android back button.
