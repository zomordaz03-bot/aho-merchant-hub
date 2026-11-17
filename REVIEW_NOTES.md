# App Review Notes — AHO Merchant (أهو للتجار)

AHO Merchant is the companion app for restaurants, groceries and pharmacies selling on the AHO delivery platform (aho-eg.com, Dakahlia, Egypt).

## Demo account
Phone and password are provided in the "App Review Information / Sign-in required" section of the store console.

## Current shell — review instructions draft
1. Launch → branded splash → official AHO merchant portal at https://www.aho-eg.com/dashboard/store.
2. Sign in using the review credentials provided privately in the store console. This is the official portal session, not a separate app account.
3. Use the portal's Orders and Products sections. Acceptance/rejection and product edits must be tested on designated review data before submission.
4. Android shell includes back, home and reload controls; back dismisses the open account menu before navigating back. Connection failures show an Arabic retry panel.
5. Open the avatar menu → account. Confirm the merchant deletion path in this live portal before submission; legacy app settings are NOT accessible through the portal shell.

## Submission blockers — do not claim these are complete
- Android changes have not been compiled or exercised on a device; no new test APK was requested.
- There is no iOS project in this checkout. Implement and verify equivalent behavior on a Mac before submitting to Apple.
- Background FCM/APNs delivery is not ready. Do not advertise native push, biometric lock, barcode scanning, AI analysis or the legacy notification inbox as accessible shell features.
- The signed-in merchant account page tested on 2026-11-17 showed no visible deletion option. Add an easy-to-find deletion entry in the official portal and verify the merchant flow, public deletion URL, retention disclosure and completion semantics before submission. Do not claim a seven-day deletion policy without confirmation.
- Complete truthful Google Data safety and Apple App Privacy declarations for both the portal and bundled SDKs, including cookies/device identifiers and order/customer data.
- Supply working review credentials, seeded review orders/products, accurate screenshots and permission to use the official website/brand.

## Minimum functionality risk
Apple guideline 4.2 requires an experience beyond a repackaged website. Branded splash, menu fitting and navigation alone do not guarantee this. Merchant order/product workflows are the core value; native order alerts and other genuinely usable merchant features would strengthen the submission once integrated and verified.

## Official references
- Apple review guidelines (2.1 completeness, 4.2 minimum functionality, 5.1 privacy): https://developer.apple.com/app-store/review/guidelines/
- Apple account deletion: https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/
- Google Webviews and Affiliate Spam: https://support.google.com/googleplay/android-developer/answer/9899034
- Google account deletion: https://support.google.com/googleplay/android-developer/answer/13327111?hl=en

No approval guarantee is implied. Do not conceal the use of web technology from reviewers.
