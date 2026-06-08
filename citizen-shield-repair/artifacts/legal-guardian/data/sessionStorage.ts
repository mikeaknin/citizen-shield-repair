import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

export type AnalysisResult = {
  severity: "low" | "medium" | "high";
  shouldContactLawyer: boolean;
  lawyerType: string;
  urgency: "immediate" | "soon" | "optional" | "none";
  keyFindings: string[];
  summary: string;
  recommendation: string;
  analyzedAt: string;
};

export type IncidentDetails = {
  location?: string;
  officerName?: string;
  badgeNumber?: string;
  agency?: string;
  citationNumber?: string;
  witnesses?: string;
  notes?: string;
  updatedAt?: string;
};

export type SavedSession = {
  id: string;
  startedAt: string;
  duration: number;
  transcript?: string;
  stopType?: "traffic" | "street" | "home" | "arrest" | "recording" | "general";
  jurisdiction?: string;
  incidentDetails?: IncidentDetails;
  phrasesDetected: Array<{
    id: string;
    timestamp: string;
    phrase: string;
    guidance: string;
  }>;
  recordingUri: string | null;
  analysis: AnalysisResult | null;
};

export type ReportQualityItem = {
  id: string;
  label: string;
  complete: boolean;
  detail: string;
  priority: "required" | "recommended";
};

export type ReportQualityScore = {
  completed: number;
  total: number;
  percent: number;
  label: string;
  summary: string;
  missing: ReportQualityItem[];
  items: ReportQualityItem[];
};

const SESSIONS_KEY = "@legal_guardian_sessions";
const MAX_SESSIONS = 30;

export async function getSessions(): Promise<SavedSession[]> {
  try {
    const stored = await AsyncStorage.getItem(SESSIONS_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveSession(session: SavedSession): Promise<void> {
  try {
    const sessions = await getSessions();
    const deduped = sessions.filter((s) => s.id !== session.id);
    const updated = [session, ...deduped].slice(0, MAX_SESSIONS);
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
  } catch {}
}

export async function updateSessionAnalysis(
  id: string,
  analysis: AnalysisResult,
): Promise<void> {
  try {
    const sessions = await getSessions();
    const updated = sessions.map((s) =>
      s.id === id ? { ...s, analysis } : s,
    );
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
  } catch {}
}

export async function updateSessionDetails(
  id: string,
  incidentDetails: IncidentDetails,
): Promise<void> {
  try {
    const sessions = await getSessions();
    const updated = sessions.map((s) =>
      s.id === id
        ? {
            ...s,
            incidentDetails: {
              ...s.incidentDetails,
              ...incidentDetails,
              updatedAt: new Date().toISOString(),
            },
          }
        : s,
    );
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
  } catch {}
}

export async function deleteSession(id: string): Promise<void> {
  try {
    const sessions = await getSessions();
    const updated = sessions.filter((s) => s.id !== id);
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
  } catch {}
}

export async function deleteAllSessions(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SESSIONS_KEY);
  } catch {}
}

function stripProtocol(domain: string): string {
  return domain.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

export function getApiBaseUrls(): string[] {
  const urls = new Set<string>();
  const explicitApiUrl = process.env.EXPO_PUBLIC_API_URL;
  const domain = process.env.EXPO_PUBLIC_DOMAIN;

  if (Platform.OS === "web") {
    // In Replit, artifact routing should make /api available on the same preview domain.
    urls.add("");
  }

  if (explicitApiUrl) {
    urls.add(explicitApiUrl.replace(/\/+$/, ""));
  }

  if (domain) {
    urls.add(`https://${stripProtocol(domain)}`);
  }

  return [...urls];
}

export function getApiBaseUrl(): string {
  return getApiBaseUrls()[0] ?? "";
}

async function postAnalyze(baseUrl: string, session: SavedSession): Promise<AnalysisResult> {
  const response = await fetch(`${baseUrl}/api/session/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      phrasesDetected: session.phrasesDetected,
      duration: session.duration,
      transcript: session.transcript ?? "",
      jurisdiction: session.jurisdiction ?? "General U.S.",
      incidentDetails: session.incidentDetails ?? {},
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error((err as any).error ?? `Analysis failed (${response.status})`);
  }

  const data = await response.json();
  if (!data?.analysis) {
    throw new Error("Analysis response was missing analysis data");
  }

  return {
    ...data.analysis,
    analyzedAt: new Date().toISOString(),
  };
}


function buildLocalAnalysis(session: SavedSession): AnalysisResult {
  const phrases = session.phrasesDetected ?? [];
  const combined = [
    session.transcript ?? "",
    session.incidentDetails?.location ?? "",
    session.incidentDetails?.officerName ?? "",
    session.incidentDetails?.badgeNumber ?? "",
    session.incidentDetails?.agency ?? "",
    session.incidentDetails?.citationNumber ?? "",
    session.incidentDetails?.witnesses ?? "",
    session.incidentDetails?.notes ?? "",
    ...(phrases.map((p) => `${p.phrase} ${p.guidance}`)),
  ].join(" ").toLowerCase();

  const highRiskTerms = [
    "under arrest",
    "arrest",
    "handcuff",
    "cuffs",
    "search",
    "frisk",
    "pat down",
    "probable cause",
    "warrant",
    "give me your phone",
    "hand over the phone",
    "stop recording",
    "delete the video",
    "force",
    "threat",
    "you are detained",
    "detained",
    "not free to go",
    "come inside",
    "open the door",
  ];
  const mediumRiskTerms = [
    "step out",
    "get out",
    "id",
    "identify",
    "where are you going",
    "what are you doing",
    "do you know why",
    "been drinking",
    "dui",
    "field sobriety",
    "consent",
    "questions",
    "where are you coming from",
    "i smell",
  ];

  const highMatches = highRiskTerms.filter((term) => combined.includes(term));
  const mediumMatches = mediumRiskTerms.filter((term) => combined.includes(term));
  const severity: AnalysisResult["severity"] =
    highMatches.length > 0
      ? "high"
      : mediumMatches.length > 0 || phrases.length >= 3
        ? "medium"
        : "low";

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
  if (session.transcript?.trim()) {
    keyFindings.push("A live transcript was saved with this stop report for review/export.");
  }
  if (session.jurisdiction && session.jurisdiction !== "General U.S.") {
    keyFindings.push(`Jurisdiction selected: ${session.jurisdiction}. State-specific laws still require attorney review.`);
  }
  if (session.incidentDetails?.location?.trim()) {
    keyFindings.push("A location or scene detail was added to the saved report.");
  }
  if (session.incidentDetails?.officerName?.trim() || session.incidentDetails?.badgeNumber?.trim()) {
    keyFindings.push("Officer identifying information was added to the saved report.");
  }
  if (mentionsArrest) keyFindings.push("The session included arrest-related language.");
  if (mentionsSearch) keyFindings.push("The session included search or frisk language, where consent and legal basis can matter.");
  if (mentionsRecordingPhone) keyFindings.push("The session involved recording or phone-related language, which may raise civil-rights concerns.");
  if (mentionsDui) keyFindings.push("The session included DUI/alcohol-related questioning.");
  if (keyFindings.length < 3) {
    keyFindings.push("Preserve the date, time, location, officer details, and any witness information while fresh.");
  }

  const mins = Math.floor(session.duration / 60);
  const secs = session.duration % 60;
  const durationText = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;

  return {
    severity,
    shouldContactLawyer,
    lawyerType,
    urgency,
    keyFindings: keyFindings.slice(0, 5),
    summary:
      phrases.length === 0
        ? `This session lasted about ${durationText}, but no specific police phrases were saved. The app cannot fully assess the stop from an empty log.`
        : `This session lasted about ${durationText} and saved ${phrases.length} police interaction${phrases.length === 1 ? "" : "s"}. Based on the saved phrases, this looks like a ${severity}-risk encounter for follow-up purposes.`,
    recommendation: shouldContactLawyer
      ? `Contact a ${lawyerType} ${urgency === "immediate" ? "as soon as possible" : "soon"}. Export the stop report, preserve the recording/transcript, write down officer names/badge numbers, and do not alter any files.`
      : "This looks lower-risk from the saved phrases, so the log does not suggest a lawyer is needed right now. Keep the report anyway and consult a lawyer if you were searched, cited, arrested, detained unusually long, threatened, injured, or feel your rights were violated.",
    analyzedAt: new Date().toISOString(),
  };
}

export async function analyzeSession(
  session: SavedSession,
): Promise<AnalysisResult> {
  const baseUrls = getApiBaseUrls();
  let lastError: unknown = null;

  for (const baseUrl of baseUrls) {
    try {
      return await postAnalyze(baseUrl, session);
    } catch (err) {
      lastError = err;
    }
  }

  console.warn("API analysis unavailable; using local legal-risk analyzer.", lastError);
  return buildLocalAnalysis(session);
}

export function getPostStopActionPlan(session: SavedSession): string[] {
  const analysis = session.analysis;
  const hasDetails = [
    session.incidentDetails?.location,
    session.incidentDetails?.officerName,
    session.incidentDetails?.badgeNumber,
    session.incidentDetails?.agency,
    session.incidentDetails?.citationNumber,
    session.incidentDetails?.witnesses,
    session.incidentDetails?.notes,
  ].some((value) => value?.trim());

  const plan = [
    "Stay calm and write down facts while they are fresh: time, place, officer details, witnesses, citations, and anything said.",
    "Preserve the transcript, recording, screenshots, and notes exactly as saved. Do not edit or delete anything.",
  ];

  if (!hasDetails) {
    plan.push("Add incident details before exporting so the report is easier for you or an attorney to review.");
  } else {
    plan.push("Review the saved incident details for accuracy before sharing the report.");
  }

  if (!analysis) {
    plan.push("Run AI analysis to get an informational risk summary and lawyer-contact recommendation.");
  } else if (analysis.shouldContactLawyer) {
    const urgencyText = analysis.urgency === "immediate" ? "as soon as possible" : "soon";
    plan.push(`Contact a ${analysis.lawyerType || "qualified attorney"} ${urgencyText} and share the exported report.`);
  } else {
    plan.push("Keep the report for your records. Consult a licensed attorney if you later receive a citation, charge, or notice.");
  }

  if (session.incidentDetails?.citationNumber?.trim()) {
    plan.push("Calendar any citation, court, payment, or response deadline from the original paperwork.");
  }

  plan.push("Remember: this is legal information, not legal advice. Laws vary by jurisdiction.");

  return plan.slice(0, 6);
}

function hasText(value?: string | null): boolean {
  return Boolean(value?.trim());
}

export function getReportQualityScore(session: SavedSession): ReportQualityScore {
  const details = session.incidentDetails;
  const items: ReportQualityItem[] = [
    {
      id: "location",
      label: "Location",
      complete: hasText(details?.location),
      detail: "Add location, cross streets, or scene description.",
      priority: "required",
    },
    {
      id: "transcript",
      label: "Transcript",
      complete: hasText(session.transcript),
      detail: "Save the live transcript or write factual notes from the encounter.",
      priority: "required",
    },
    {
      id: "analysis",
      label: "AI Analysis",
      complete: Boolean(session.analysis),
      detail: "Run informational AI analysis before exporting the final report.",
      priority: "required",
    },
    {
      id: "officer",
      label: "Officer ID",
      complete: hasText(details?.officerName) || hasText(details?.badgeNumber),
      detail: "Add officer name or badge number if you know it.",
      priority: "recommended",
    },
    {
      id: "agency",
      label: "Agency",
      complete: hasText(details?.agency),
      detail: "Add the police department or agency if known.",
      priority: "recommended",
    },
    {
      id: "citation",
      label: "Citation / Case #",
      complete: hasText(details?.citationNumber),
      detail: "Add ticket, citation, case, or incident number from paperwork.",
      priority: "recommended",
    },
    {
      id: "witnesses",
      label: "Witnesses",
      complete: hasText(details?.witnesses),
      detail: "Add witness names or contact notes if anyone saw the encounter.",
      priority: "recommended",
    },
    {
      id: "notes",
      label: "Narrative Notes",
      complete: hasText(details?.notes),
      detail: "Add a calm factual summary while the details are fresh.",
      priority: "recommended",
    },
  ];

  const completed = items.filter((item) => item.complete).length;
  const total = items.length;
  const percent = Math.round((completed / total) * 100);
  const missing = items.filter((item) => !item.complete);
  const missingRequired = missing.filter((item) => item.priority === "required");
  const summary =
    percent >= 88
      ? "Strong report. Review it for accuracy before sharing with an attorney or saving for records."
      : percent >= 63
        ? "Good start. A few more details can make the report easier to review later."
        : missingRequired.length > 0
          ? "Needs core details before export. Add the required items first if you can do so safely."
          : "Helpful notes are saved. Add recommended details to make the report easier to review.";

  return {
    completed,
    total,
    percent,
    label: `Report ${completed}/${total} Complete`,
    summary,
    missing,
    items,
  };
}

export function formatSessionDate(isoDate: string): string {
  const d = new Date(isoDate);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}
