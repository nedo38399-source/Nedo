# VYBE — Android & iOS Mobile Build Guide

VYBE runs natively as an installable **PWA** on Android Chrome and iOS Safari out of the box (`manifest` + service worker + `apple-touch-icon.png`). To publish binary builds to Google Play Store and Apple App Store, wrap the built `dist/` bundle using **Capacitor**:

## 1. Initialize Capacitor
```bash
npm run build
npm install @capacitor/core @capacitor/cli
npx cap init VYBE com.vybe.social --web-dir dist
```

## 2. Android Build Instructions
1. Install Android platform and sync web assets:
   ```bash
   npm install @capacitor/android
   npx cap add android
   npx cap sync android
   ```
2. Add your `google-services.json` from Firebase Console into `android/app/google-services.json`.
3. Open in Android Studio:
   ```bash
   npx cap open android
   ```
4. Build release APK/AAB via **Build -> Generate Signed Bundle / APK** or CLI:
   ```bash
   cd android && ./gradlew bundleRelease
   ```

## 3. iOS Build Instructions (macOS + Xcode)
1. Install iOS platform and sync web assets:
   ```bash
   npm install @capacitor/ios
   npx cap add ios
   npx cap sync ios
   ```
2. Add `GoogleService-Info.plist` from Firebase Console to `ios/App/App/`.
3. Open in Xcode:
   ```bash
   npx cap open ios
   ```
4. Select your Team & Signing Certificate under **Signing & Capabilities**, enable **Push Notifications** and **Sign in with Apple**, then run **Product -> Archive** for App Store Connect.
