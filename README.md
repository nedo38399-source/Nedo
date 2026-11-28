# VYBE — Connect. Create. Discover.

## Overview & Stack Decision
Because this workspace environment runs Node.js + Vite without a local Flutter SDK, **VYBE** is architected as a **mobile-first Progressive Web App (PWA)** powered by **React 19, TypeScript, Tailwind CSS v4, Firebase Authentication, and Cloud Firestore**, ready for packaging into native **Android (.apk/.aab)** and **iOS (.ipa)** shells via Capacitor (see `ANDROID_IOS_BUILD.md`).

## Project Structure
- `firebase-blueprint.json` — Entity schemas & Firestore collection paths.
- `firestore.rules` — Hardened ABAC/RBAC Firestore security rules.
- `firestore.indexes.json` — Composite query indexes.
- `firestore.rules.test.ts` & `security_spec.md` — Security TDD specifications.
- `src/lib/firebase.ts` — Firebase initialization, providers, connection test, and structured error handler.
- `src/services/vybeData.ts` — Real-time Firestore queries, mutations, and starter content seeding.
- `src/i18n/translations.ts` — Complete English (LTR) & Arabic (RTL) localization dictionary.
- `src/components/` — All 24 primary screens plus the role-verified Admin Dashboard.

## Installation & Local Development
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```
3. Run TypeScript & security rules checks:
   ```bash
   npm run lint
   npx eslint firestore.rules
   npx tsx firestore.rules.test.ts
   ```
4. Build production bundle:
   ```bash
   npm run build
   ```

## Authentication Provider Setup
Google Sign-In is configured automatically. To enable **Email/Password** and **Apple Sign-In**:
1. Open the Firebase Console -> **Authentication** -> **Sign-in method**.
2. Enable **Email/Password** (and optional Email link).
3. Enable **Apple** and supply your Apple Services ID / Team ID / Key.

## Deployment
- Deploy Firestore rules and composite indexes:
  ```bash
  firebase deploy --only firestore:rules,firestore:indexes
  ```
- Host the `dist/` output on Firebase Hosting, Cloud Run, or Vercel.
