# App Review Notes — AHO Partner

AHO Partner is the companion app for restaurants, groceries and pharmacies selling on the AHO delivery platform (aho-eg.com, Dakahlia, Egypt).

## Demo account
Phone and password are provided in the "App Review Information / Sign-in required" section of the store console.

## Current app — review instructions draft
1. Launch → bundled merchant sign-in or dashboard with a saved merchant session; no onboarding or biometric lock. The external dashboard is not loaded.
2. Sign in using review credentials provided privately in the store console. These are the existing Aho merchant credentials, not another account.
3. Use the local Orders and Products tabs. Acceptance/rejection and product mutations must be tested on designated review data before submission.
4. Use the bottom tabs, in-screen refresh and Arabic retry states; Capacitor App handles hardware back and official HTTPS links to local screens.
5. Open Settings → Delete account. Verify the server's retention, cancellation and completion semantics before submission without deleting a production store.

## Submission blockers — do not claim these are complete
- Android 1.0.11 (Build 12) has been packaged as a debug test APK; physical-device acceptance remains unverified. Source verification: 172 tests passed on December 9, 2026. This is not an iOS archive.
- There is no iOS project in this checkout. Implement and verify equivalent behavior on a Mac before submitting to Apple.
- Background FCM/APNs delivery is not ready. Local opt-in polling/inbox is restored; barcode integration requires physical-device checks. Fingerprint and Face ID app locking has been removed. Hosted analysis and registration must be verified from the bundled origin before advertising them.
- Local settings contains account deletion. Verify the merchant flow, public deletion URL, retention disclosure and completion semantics before submission; do not assume the fallback seven-day text is a confirmed policy.
- Complete truthful Google Data safety and Apple App Privacy declarations for both the portal and bundled SDKs, including device identifiers and order/customer data; merchant API authentication uses Bearer without cookies.
- Supply working review credentials, seeded review orders/products, accurate screenshots and permission to use the official website/brand.

## Minimum functionality risk
This is a Capacitor hybrid app with bundled React screens, not Swift/Kotlin-native UI. Apple guideline 4.2 requires meaningful functionality: local merchant workflows improve the experience but do not guarantee acceptance. Do not describe the conversion as eliminating WebView technology entirely.

## Official references
- Apple review guidelines (2.1 completeness, 4.2 minimum functionality, 5.1 privacy): https://developer.apple.com/app-store/review/guidelines/
- Apple account deletion: https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/
- Google Webviews and Affiliate Spam: https://support.google.com/googleplay/android-developer/answer/9899034
- Google account deletion: https://support.google.com/googleplay/android-developer/answer/13327111?hl=en

No approval guarantee is implied. Do not conceal the use of web technology from reviewers.
