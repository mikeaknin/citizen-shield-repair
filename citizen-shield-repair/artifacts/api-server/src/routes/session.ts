import { Router } from "express";
import OpenAI from "openai";

const router = Router();

type PhraseDetected = {
  id?: string;
  phrase: string;
  guidance: string;
  timestamp: string;
};

type IncidentDetails = {
  location?: string;
  officerName?: string;
  badgeNumber?: string;
  agency?: string;
  citationNumber?: string;
  witnesses?: string;
  notes?: string;
};

type AnalysisResult = {
  severity: "low" | "medium" | "high";
  shouldContactLawyer: boolean;
  lawyerType: string;
  urgency: "immediate" | "soon" | "optional" | "none";
  keyFindings: string[];
  summary: string;
  recommendation: string;
};

const HIGH_RISK_TERMS = [
  "under arrest",
  "arrest",
  "handcuff",
  "cuffs",
  "search your car",
  "search the vehicle",
  "search you",
  "search",
  "frisk",
  "pat down",
  "probable cause",
  "give me your phone",
  "hand over the phone",
  "stop recording",
  "delete the video",
  "warrant",
  "come in",
  "open the door",
  "detained",
  "not free to go",
  "force",
  "threat",
];

const MEDIUM_RISK_TERMS = [
  "step out",
  "get out",
  "id",
  "identify",
  "where are you going",
  "what are you doing",
  "do you know why",
  "questions",
  "where are you coming from",
  "been drinking",
  "dui",
  "field sobriety",
  "consent",
  "i smell",
];

function normalize(value: unknown): string {
  return String(value ?? "").toLowerCase();
}

function safePhraseList(phrases: PhraseDetected[]): PhraseDetected[] {
  return phrases
    .filter((p) => typeof p?.phrase === "string" || typeof p?.guidance === "string")
    .map((p) => ({
      id: p.id,
      phrase: String(p.phrase ?? "Unknown interaction").slice(0, 500),
      guidance: String(p.guidance ?? "").slice(0, 1200),
      timestamp: String(p.timestamp ?? new Date().toISOString()),
    }))
    .slice(0, 50);
}

function safeIncidentDetails(details: unknown): IncidentDetails {
  const raw = details && typeof details === "object" ? details as Record<string, unknown> : {};
  return {
    location: String(raw.location ?? "").slice(0, 500),
    officerName: String(raw.officerName ?? "").slice(0, 200),
    badgeNumber: String(raw.badgeNumber ?? "").slice(0, 120),
    agency: String(raw.agency ?? "").slice(0, 240),
    citationNumber: String(raw.citationNumber ?? "").slice(0, 160),
    witnesses: String(raw.witnesses ?? "").slice(0, 1000),
    notes: String(raw.notes ?? "").slice(0, 3000),
  };
}

function formatIncidentDetails(details: IncidentDetails): string {
  const rows = [
    ["Location", details.location],
    ["Officer name", details.officerName],
    ["Badge number", details.badgeNumber],
    ["Agency / department", details.agency],
    ["Citation / case number", details.citationNumber],
    ["Witnesses", details.witnesses],
    ["User notes", details.notes],
  ].filter(([, value]) => value?.trim());

  return rows.length
    ? rows.map(([label, value]) => `${label}: ${value}`).join("\n")
    : "No incident details provided.";
}

function buildFallbackAnalysis(
  phrasesDetected: PhraseDetected[],
  duration: number,
  transcript = "",
  jurisdiction = "General U.S.",
  incidentDetails: IncidentDetails = {},
): AnalysisResult {
  const phrases = safePhraseList(phrasesDetected);
  const combined = normalize(
    [
      transcript,
      formatIncidentDetails(incidentDetails),
      phrases.map((p) => `${p.phrase} ${p.guidance}`).join(" "),
    ].join(" "),
  );

  const highMatches = HIGH_RISK_TERMS.filter((term) => combined.includes(term));
  const mediumMatches = MEDIUM_RISK_TERMS.filter((term) => combined.includes(term));

  const severity: AnalysisResult["severity"] =
    highMatches.length > 0 ? "high" : mediumMatches.length > 0 || phrases.length >= 3 ? "medium" : "low";

  const mentionsSearch = combined.includes("search") || combined.includes("frisk");
  const mentionsArrest = combined.includes("arrest");
  const mentionsRecordingPhone = combined.includes("record") || combined.includes("phone");
  const mentionsDui = combined.includes("drinking") || combined.includes("dui") || combined.includes("alcohol");

  let lawyerType = "none";
  if (mentionsArrest) lawyerType = "criminal defense attorney";
  else if (mentionsSearch || mentionsRecordingPhone || combined.includes("warrant")) lawyerType = "civil rights attorney";
  else if (mentionsDui || combined.includes("license") || combined.includes("registration")) lawyerType = "traffic attorney";
  else if (severity === "medium") lawyerType = "general practice attorney";

  const shouldContactLawyer = severity === "high" || severity === "medium";
  const urgency: AnalysisResult["urgency"] =
    severity === "high" ? "immediate" : severity === "medium" ? "soon" : "none";

  const keyFindings: string[] = [];
  if (phrases.length === 0) {
    keyFindings.push("No specific police phrases were saved during the session.");
  } else {
    keyFindings.push(`${phrases.length} interaction${phrases.length === 1 ? "" : "s"} were logged during the encounter.`);
  }
  if (transcript.trim()) keyFindings.push("A live transcript was included with this report.");
  if (jurisdiction && jurisdiction !== "General U.S.") keyFindings.push(`Jurisdiction selected: ${jurisdiction}; state-specific attorney review is still recommended.`);
  if (incidentDetails.location?.trim()) keyFindings.push("The report includes a saved location or scene description.");
  if (incidentDetails.officerName?.trim() || incidentDetails.badgeNumber?.trim()) keyFindings.push("Officer identifying information was saved for follow-up.");
  if (incidentDetails.citationNumber?.trim()) keyFindings.push("A citation or case number was saved, so attorney or court follow-up may be useful.");
  if (mentionsArrest) keyFindings.push("The encounter may have involved an arrest or arrest warning.");
  if (mentionsSearch) keyFindings.push("The encounter included search/frisk language, so consent and probable-cause issues may matter.");
  if (mentionsRecordingPhone) keyFindings.push("The encounter involved recording or phone-related language, which can raise civil-rights concerns.");
  if (mentionsDui) keyFindings.push("The encounter included DUI/alcohol-related questioning.");
  if (keyFindings.length < 3 && mediumMatches.length > 0) {
    keyFindings.push("The stop included questioning or compliance requests that are worth documenting.");
  }
  if (keyFindings.length < 3) {
    keyFindings.push("Save the date, time, location, officer details, and any witness information while it is fresh.");
  }

  const durationText = duration < 60 ? `${duration} seconds` : `${Math.floor(duration / 60)} minutes ${duration % 60} seconds`;

  return {
    severity,
    shouldContactLawyer,
    lawyerType,
    urgency,
    keyFindings: keyFindings.slice(0, 4),
    summary:
      phrases.length === 0
        ? `This session lasted about ${durationText}, but no specific police phrases were detected. Because the app did not capture details, the legal risk cannot be fully assessed from the saved log alone.`
        : `This session lasted about ${durationText} and logged ${phrases.length} police interaction${phrases.length === 1 ? "" : "s"}. Based on the saved phrases, this appears to be a ${severity}-risk encounter for follow-up purposes.`,
    recommendation: shouldContactLawyer
      ? `Consider contacting a ${lawyerType} and share the exported session report. Do not alter the recording or notes; preserve everything exactly as saved.`
      : "This looks like a lower-risk session from the saved phrases, so the saved log does not suggest a lawyer is needed right now. Keep the report anyway and consult a lawyer if you received a citation, were searched, were detained unusually long, or feel your rights were violated.",
  };
}

function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY || process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  if (!apiKey) return null;

  const baseURL = process.env.OPENAI_BASE_URL || process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
  return new OpenAI({ apiKey, ...(baseURL ? { baseURL } : {}) });
}

function parseAnalysis(content: string): AnalysisResult {
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  const raw = JSON.parse(jsonMatch ? jsonMatch[0] : content);
  return {
    severity: raw.severity === "high" || raw.severity === "medium" || raw.severity === "low" ? raw.severity : "medium",
    shouldContactLawyer: Boolean(raw.shouldContactLawyer),
    lawyerType: typeof raw.lawyerType === "string" ? raw.lawyerType : "general practice attorney",
    urgency:
      raw.urgency === "immediate" || raw.urgency === "soon" || raw.urgency === "optional" || raw.urgency === "none"
        ? raw.urgency
        : "optional",
    keyFindings: Array.isArray(raw.keyFindings) ? raw.keyFindings.map(String).slice(0, 5) : [],
    summary: typeof raw.summary === "string" ? raw.summary : "Analysis completed.",
    recommendation: typeof raw.recommendation === "string" ? raw.recommendation : "Save the report and consult a qualified lawyer if you are concerned.",
  };
}

router.post("/session/analyze", async (req, res) => {
  try {
    const { phrasesDetected, duration } = req.body as {
      phrasesDetected: PhraseDetected[];
      duration: number;
      transcript?: string;
      jurisdiction?: string;
      incidentDetails?: IncidentDetails;
    };

    if (!phrasesDetected || !Array.isArray(phrasesDetected)) {
      res.status(400).json({ error: "Invalid session data" });
      return;
    }

    const cleanPhrases = safePhraseList(phrasesDetected);
    const safeDuration = Number.isFinite(Number(duration)) ? Math.max(0, Number(duration)) : 0;
    const safeTranscript = String((req.body as any).transcript ?? "").slice(0, 12000);
    const safeJurisdiction = String((req.body as any).jurisdiction ?? "General U.S.").slice(0, 80);
    const safeDetails = safeIncidentDetails((req.body as any).incidentDetails);
    const fallbackAnalysis = buildFallbackAnalysis(cleanPhrases, safeDuration, safeTranscript, safeJurisdiction, safeDetails);
    const client = getOpenAIClient();

    if (!client) {
      res.json({
        success: true,
        source: "rule-based-fallback",
        note: "No OpenAI key was found, so Citizen Shield used its built-in legal risk analyzer.",
        analysis: fallbackAnalysis,
      });
      return;
    }

    const mins = Math.floor(safeDuration / 60);
    const secs = safeDuration % 60;
    const durationText = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;

    const sessionSummary =
      cleanPhrases.length === 0
        ? "No specific phrases were detected — the user manually activated the session."
        : cleanPhrases
            .map((p, i) => `${i + 1}. Police phrase: "${p.phrase}" → Guidance shown: "${p.guidance}"`)
            .join("\n");

    const systemPrompt = `You are a legal information assistant for Citizen Shield, an app that helps people safely understand their rights during law enforcement encounters.
You are not the user's lawyer and you do not give legal advice. You provide cautious legal information, preserve safety, and recommend consulting a licensed attorney when appropriate.
Do not tell users to physically resist, ignore lawful orders, or escalate a police encounter.
Always respond with valid JSON only — no markdown and no extra text.`;

    const userPrompt = `Analyze this law enforcement encounter log and give a cautious legal-risk assessment.

Session Duration: ${durationText}
Jurisdiction selected by user: ${safeJurisdiction}
Total interactions flagged: ${cleanPhrases.length}

Live transcript, if available:
${safeTranscript || "No transcript provided."}

Incident details saved by user:
${formatIncidentDetails(safeDetails)}

Detected interactions in saved order:
${sessionSummary}

Respond ONLY with this JSON structure:
{
  "severity": "low" or "medium" or "high",
  "shouldContactLawyer": true or false,
  "lawyerType": "criminal defense attorney" or "civil rights attorney" or "traffic attorney" or "general practice attorney" or "none",
  "urgency": "immediate" or "soon" or "optional" or "none",
  "keyFindings": ["finding 1", "finding 2", "finding 3"],
  "summary": "2-3 sentence plain-English summary of what happened",
  "recommendation": "Specific next steps the person should take"
}

Severity guide:
- "high": arrest, charge, search/frisk, phone seizure, evidence issue, warrant issue, or obvious rights concern.
- "medium": asked to step out, asked for consent to search, stop-and-identify issue, DUI questioning, prolonged questioning, or confusing escalation.
- "low": routine license/registration check or brief questioning with no escalation.

Lawyer guide:
- "criminal defense attorney": arrested, cited, charged, DUI/criminal investigation, or criminal exposure.
- "civil rights attorney": potential unlawful search, seizure, retaliation for recording, excessive force, or wrongful detention.
- "traffic attorney": traffic citation, vehicle stop, DUI-related road issue.
- "general practice attorney": mild concerns worth a consultation.
- "none": truly routine stop with no legal concerns.

Urgency guide:
- "immediate": arrested, charged, searched, phone seized, or rights clearly implicated.
- "soon": within a week — concerning but not emergency.
- "optional": low-stakes but consultation may help.
- "none": no meaningful legal concern from the saved log.`;

    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 900,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const content = completion.choices[0]?.message?.content?.trim();
    if (!content) {
      res.json({ success: true, source: "rule-based-fallback", analysis: fallbackAnalysis });
      return;
    }

    const analysis = parseAnalysis(content);
    res.json({ success: true, source: "openai", analysis });
  } catch (error) {
    req.log.error(error, "Session analysis failed; returning fallback analysis");
    const phrasesDetected = Array.isArray(req.body?.phrasesDetected) ? req.body.phrasesDetected : [];
    const duration = Number.isFinite(Number(req.body?.duration)) ? Number(req.body.duration) : 0;
    const transcript = String(req.body?.transcript ?? "").slice(0, 12000);
    const jurisdiction = String(req.body?.jurisdiction ?? "General U.S.").slice(0, 80);
    const incidentDetails = safeIncidentDetails(req.body?.incidentDetails);
    res.json({
      success: true,
      source: "rule-based-fallback",
      note: "AI analysis failed, so Citizen Shield used its built-in legal risk analyzer.",
      analysis: buildFallbackAnalysis(phrasesDetected, duration, transcript, jurisdiction, incidentDetails),
    });
  }
});

export default router;
