# Citizen Shield — Codex Handoff Prompt

You are being given a corrected Expo / React Native Replit project ZIP for Citizen Shield.

CRITICAL:
- Do NOT convert this to Vite.
- Do NOT convert this to a normal React web app.
- Do NOT rebuild from scratch.
- Do NOT remove existing features.
- Preserve the Expo / React Native app structure.

Project structure:
- `artifacts/legal-guardian/` is the Expo mobile app.
- `artifacts/api-server/` is the backend/API server.

Main features to preserve:
- Shield Mode / Monitor screen
- live transcript / listening flow
- real-time rights-aware suggested responses
- test/demo phrases
- Rights screen
- Contacts screen
- History screen
- saved stop/session logs
- AI legal analysis
- lawyer recommendation: risk level, urgency, lawyer type, shouldContactLawyer, findings, next steps
- export/report functionality
- legal safety disclaimers and guardrails

Current goal:
Inspect the project, run it, and fix only remaining runtime/build/preview issues. Make it ready to hand back to Replit and preview as the original Expo app.

Focus areas:
1. Verify package scripts and install commands.
2. Verify Expo dev preview works.
3. Verify API server starts.
4. Fix microphone/listening/transcript issues without changing the architecture.
5. Verify session history saves transcript and analysis results.
6. Verify the Analyze Session flow works with API and fallback logic.
7. Verify export/report flow includes transcript and legal analysis.
8. Ensure no private API keys are hardcoded in frontend code.

Legal safety:
- This app provides legal information, not legal advice.
- Do not tell users to resist police.
- Do not tell users to ignore lawful orders.
- Always include calm, safe phrasing.
- Laws vary by jurisdiction.
- Recommend a licensed attorney for situation-specific advice.

Deliverable:
Return a corrected ZIP based on this Expo project, plus exact Replit run instructions and a short list of files changed.
