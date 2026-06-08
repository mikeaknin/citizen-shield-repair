# Citizen Shield — Replit Handoff Build

This ZIP is the corrected Replit-ready version with the missing app features restored and upgraded before handoff.

## What was added/fixed

- Replit-ready workspace structure preserved (`.replit`, `pnpm-workspace.yaml`, app + API server).
- Real-time listening flow remains connected to the Monitor screen.
- Added **Start Stop → Live Rights Coach → End & Save → Analyze → Lawyer Recommendation → Export Report** flow messaging.
- Added **I’m Being Pulled Over / Shield Mode** quick-start card.
- Added **Test Mode** language so the app is easy to verify without needing a real police stop.
- Added **safety guardrails** in the live UI: do not physically resist, follow lawful orders, calmly refuse consent to searches.
- Added **jurisdiction placeholder** chips so the app is ready for state-specific law expansion.
- Added saved **live transcript** to session history, report export, and analysis payloads.
- Strengthened local fallback legal-risk analyzer for arrest/search/detention/phone/recording/DUI issues.
- Kept AI/server analysis route but protected the app with a local fallback when API keys are missing.
- Preserved History, saved session cards, lawyer recommendation, urgency, risk level, and PDF report export.

## Replit start command

Use the existing Replit command:

```bash
pnpm install
pnpm run dev
```

## Environment variables for real AI analysis

Optional. The app works without them by using the built-in fallback analyzer.

```bash
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-4o-mini
```

## Notes for testing

1. Open the Monitor tab.
2. Tap **I’m Being Pulled Over** or **Start Stop**.
3. Use Test Mode buttons such as search, ID, arrest, phone, or DUI prompts.
4. Tap **End & Save**.
5. Open History.
6. Expand the session.
7. Tap **Analyze with AI — Should I Contact a Lawyer?**.
8. Export report.

Legal disclaimer is still included: the app provides legal information, not legal advice.
