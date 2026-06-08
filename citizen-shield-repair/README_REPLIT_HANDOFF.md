# Citizen Shield — Corrected Replit Handoff

This ZIP is based on the original Expo / React Native Replit project structure, not the wrong Bolt/Vite rebuild.

## What this version preserves
- Expo / React Native mobile app structure
- API server workspace
- Monitor / Shield Mode
- Rights screen
- Contacts screen
- History screen
- session history
- AI legal analysis
- lawyer recommendation flow
- export/report logic

## Fixes/upgrades included
- Better speech recognition restart/stop handling
- Transcript is saved into session history
- Transcript is included in legal analysis
- Transcript is included in export report
- Local fallback legal-risk analyzer if API/OpenAI fails
- Safer backend model/env handling
- Replit-ready workspace files preserved

## Replit instruction
Import this ZIP into Replit. Do not convert to Vite. Do not rebuild from scratch. Run the existing Expo/Replit app and fix only runtime/preview issues if any remain.
