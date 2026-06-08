# Citizen Shield — Replit Drop-In Prompt

You are opening the original Replit Citizen Shield app, not the simplified Bolt frontend.

Please run this project as a PNPM workspace. The app has two services:

1. Expo app: `@workspace/legal-guardian`
   - Monitor screen
   - real-time microphone speech detection
   - rights-aware response cards
   - session history
   - emergency contacts
   - PDF report export

2. API server: `@workspace/api-server`
   - `/api/healthz`
   - `/api/session/analyze`
   - analyzes saved encounter history and recommends whether the user should contact a lawyer

Target: Replit handoff only. This is NOT the simplified Bolt frontend.

Start command:

```bash
pnpm install
pnpm run dev
```

Important fixes already included:

- Uses the original Replit/Expo app structure, not the Bolt one-file demo.
- Restores the History tab and AI/legal-risk analysis flow.
- Fixes web speech recognition so it does not restart after being stopped.
- Keeps live listening + manual phrase testing.
- Makes `/api/session/analyze` robust: it uses OpenAI when an API key exists and falls back to a built-in legal-risk analyzer when no key is configured.
- Supports either `OPENAI_API_KEY` or Replit's `AI_INTEGRATIONS_OPENAI_API_KEY` / `AI_INTEGRATIONS_OPENAI_BASE_URL`.

Secrets:

For real AI analysis, set either:

- `OPENAI_API_KEY`

Optional:

- `OPENAI_MODEL` — defaults to `gpt-4o-mini`
- `OPENAI_BASE_URL` — only needed for non-default OpenAI-compatible providers

Safety rule:

This app provides legal information, not legal advice. Do not remove the disclaimers. Do not instruct users to resist, ignore lawful orders, or escalate an encounter.


History / lawyer analysis requirement:

Keep the original History tab. Saved sessions must be analyzable from History with the “Analyze with AI — Should I Contact a Lawyer?” button. The API should use OpenAI when a key is present and the built-in fallback analyzer when no key is present, so the feature remains testable without paid API credits.
