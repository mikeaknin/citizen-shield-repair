# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### Citizen Shield (Mobile App — Expo)
**Path:** `artifacts/legal-guardian/`  
**Preview:** `/` (root)  
**Bundle ID:** `com.citizenshield.app`

A mobile app to help users navigate law enforcement encounters safely. Targets iPhone (iOS) as primary platform.

#### Features
- **Monitor Screen**: ACTIVATE button starts a session with audio recording + persistent lock screen notification. Real-time speech recognition detects police phrases (native on iOS via `expo-speech-recognition`, Web Speech API on web). Each detection shows instant legal guidance with TTS readout and updates the live lock screen notification.
- **Rights Screen**: Browse legal rights by US state — Stop & Identify laws, recording consent laws, vehicle stop rules, and home entry rights.
- **Contacts Screen**: Add emergency contacts who receive an SMS with GPS location when the emergency alert is triggered.
- **History Screen**: All sessions are auto-saved. Each session card shows detected phrases, duration, and has an "Analyze with AI" button that calls GPT-4 via the API server to assess encounter severity and recommend whether to contact a lawyer.

#### Push Notifications (iOS)
- Persistent monitoring notification on lock screen during active sessions — updates live with phrase count
- Phrase detection alert when a police keyword is recognized
- Emergency alert confirmation after SMS is sent
- Session saved notification with AI analysis prompt

#### EAS Build (App Store)
- `eas.json` configured with `development`, `preview`, and `production` build profiles
- `expo-dev-client` installed for full-featured development builds (unlocks native speech recognition + full notifications)
- Bundle ID: `com.citizenshield.app`

To build for iPhone:
1. `npm install -g eas-cli` (already installed globally in this environment)
2. `eas login` — log in with your Expo account
3. `eas init` — links project and fills in `projectId` in `app.json`
4. Fill in `EXPO_PUBLIC_DOMAIN` in `eas.json` with your Replit dev/production domain
5. `pnpm --filter @workspace/legal-guardian run eas:build:dev` — builds dev client (install on iPhone, unlocks all features)
6. `pnpm --filter @workspace/legal-guardian run eas:build:preview` — TestFlight release build
7. `pnpm --filter @workspace/legal-guardian run eas:build:production` — App Store submission build
8. `pnpm --filter @workspace/legal-guardian run eas:submit:ios` — submits to App Store Connect

#### Key Files
- `app/(tabs)/index.tsx` — Monitor/home screen with speech detection UI
- `app/(tabs)/rights.tsx` — State legal rights browser
- `app/(tabs)/contacts.tsx` — Emergency contacts management
- `app/(tabs)/history.tsx` — Session history + AI analysis
- `app/(tabs)/_layout.tsx` — Tab navigation (4 tabs)
- `context/AppContext.tsx` — Global state (session, recording, contacts, saved sessions, notifications)
- `data/guidanceData.ts` — Police phrase → legal guidance mapping (5 categories, 20+ scenarios)
- `data/rightsData.ts` — State rights data (20 states)
- `data/sessionStorage.ts` — AsyncStorage persistence for sessions + API analyze call
- `services/speechRecognition.ts` — Cross-platform speech detection (native iOS + web fallback)
- `services/notifications.ts` — Push notifications (monitoring, phrase detected, emergency, session saved)
- `services/tts.ts` — Text-to-speech via expo-speech
- `constants/colors.ts` — Dark protective theme
- `eas.json` — EAS Build configuration (development / preview / production profiles)

#### Packages
- `expo-av` — Audio recording during sessions
- `expo-speech-recognition` — Native iOS speech detection (requires dev build)
- `expo-speech` — Text-to-speech for rights readout
- `expo-notifications` — Push + local notifications (persistent lock screen monitoring banner)
- `expo-location` — GPS for emergency alerts
- `expo-sms` — SMS emergency alerts
- `expo-dev-client` — Enables all native features in development builds
- `@react-native-async-storage/async-storage` — Local persistence

### API Server
**Path:** `artifacts/api-server/`  
**Preview:** `/api`

Express 5 backend used by the mobile app.

#### Routes
- `GET /api/healthz` — Health check
- `POST /api/session/analyze` — Takes `{ phrasesDetected, duration }`, calls GPT-4 via `@workspace/integrations-openai-ai-server`, returns severity assessment and lawyer recommendation

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
