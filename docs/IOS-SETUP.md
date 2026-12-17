# AHO Partner — iOS setup (for the iPhone developer)

The repo has no `ios/` folder yet. Create it once, exactly like this.

## 1. Create the iOS project (CocoaPods, not SPM)

The barcode plugin (`@capacitor-mlkit/barcode-scanning`) uses Google ML Kit, which **only supports CocoaPods** on iOS.
Capacitor 8 creates new projects with Swift Package Manager by default, so pass the flag:

```bash
npm install
npm run build
mkdir -p dist/client && cp -R .output/public/. dist/client/   # webDir used by Capacitor
npx cap add ios --packagemanager CocoaPods
npx cap sync ios
cd ios/App && pod install && cd ../..
```

## 2. App identity

- Bundle ID: `com.ahoeg.merchant` (register it in Apple Developer if it is not there).
- Display name: AHO Partner.
- Version: same as Android (`android/app/build.gradle` → `versionName` / `versionCode`).

## 3. Info.plist (`ios/App/App/Info.plist`)

```xml
<key>NSCameraUsageDescription</key>
<string>بنستخدم الكاميرا لمسح باركود المنتجات وتأكيد الطلب.</string>
```

The barcode scanner on iPhone opens its own camera screen (ML Kit + the iPhone camera).
The app asks for camera permission first; on Android it uses Google's scanner from Play services instead.

## 4. Push notifications

- Copy `native-config/ios/GoogleService-Info.plist` into `ios/App/App/` and add it to the App target in Xcode.
- Xcode → Signing & Capabilities: add **Push Notifications** and **Background Modes → Remote notifications**.
- Upload the APNs key (.p8) to Firebase. Keep the key file off the repo.

## 5. Check before uploading

- Scan a product barcode from an order on a real iPhone (simulators have no camera).
- Login, new-order notification, accept order, share.
