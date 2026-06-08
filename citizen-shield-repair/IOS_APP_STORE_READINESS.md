# Citizen Shield iPhone Readiness

This repo is ready for mobile web testing on Vercel, but it is not App Store-ready yet. Use this as the working checklist before submitting a native iPhone build.

## What is working now

- Expo Router app structure is preserved.
- Shield Mode can record sessions, save transcripts, detect police phrases, and generate rights-aware guidance.
- History preserves saved sessions, incident details, AI analysis, lawyer-contact recommendation, report-quality score, and PDF export.
- The Vercel deployment provides the API endpoint used by native builds through `EXPO_PUBLIC_API_URL`.
- Safe fallback analysis runs locally if the API cannot be reached.
- The app now has dark-mode-first icon, adaptive icon, and splash assets in `artifacts/legal-guardian/assets/images`.
- In-app Privacy & Trust language and delete-all session controls are live.
- Draft App Store metadata is in `APP_STORE_METADATA.md`.
- Draft privacy policy copy is in `PRIVACY_POLICY.md`.

## Native iPhone blockers

- Run `eas init` and replace the Expo Updates placeholder in `artifacts/legal-guardian/app.json`.
- Choose the final public app name, bundle identifier, and App Store category.
- Publish the privacy policy and support page URLs, then add them in App Store Connect.
- Test speech recognition on a real iPhone development build. Expo Go is not enough for the native speech module.
- Test microphone, speech recognition, emergency contact SMS, passcode lock, PDF export, and app resume behavior on device.
- Configure Apple Developer account, signing, App Store Connect app ID, screenshots, age rating, and review notes.
- Decide whether incident recordings/transcripts remain local-only or sync anywhere. If sync is added, complete security review first.

## Local native commands

From the repo root:

```bash
corepack pnpm install
corepack pnpm --filter @workspace/legal-guardian run typecheck
corepack pnpm --filter @workspace/legal-guardian run eas:setup
corepack pnpm --filter @workspace/legal-guardian run eas:build:dev
```

For a store candidate after the checklist is complete:

```bash
corepack pnpm --filter @workspace/legal-guardian run eas:build:production
corepack pnpm --filter @workspace/legal-guardian run eas:submit:ios
```

## Current production test URL

https://citizen-shield-repair.vercel.app
