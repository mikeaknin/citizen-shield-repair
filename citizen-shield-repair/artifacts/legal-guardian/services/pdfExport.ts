import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

import {
  AnalysisResult,
  SavedSession,
  formatDuration,
  formatSessionDate,
  getPostStopActionPlan,
  getReportQualityScore,
} from "@/data/sessionStorage";

function severityColor(severity: AnalysisResult["severity"]): string {
  return { low: "#71717A", medium: "#A3A3A3", high: "#DC2626" }[severity];
}

function urgencyLabel(urgency: AnalysisResult["urgency"]): string {
  return {
    immediate: "Contact a Lawyer Immediately",
    soon: "Contact a Lawyer Soon",
    optional: "Optional Consultation",
    none: "No Legal Action Needed",
  }[urgency];
}

function urgencyColor(urgency: AnalysisResult["urgency"]): string {
  return { immediate: "#DC2626", soon: "#A3A3A3", optional: "#EF4444", none: "#71717A" }[urgency];
}

function detailRow(label: string, value?: string): string {
  const clean = value?.trim();
  if (!clean) return "";
  return `
    <div class="detail-row">
      <div class="detail-label">${escHtml(label)}</div>
      <div class="detail-value">${escHtml(clean)}</div>
    </div>`;
}

function generateHTML(session: SavedSession): string {
  const analysis = session.analysis;
  const quality = getReportQualityScore(session);
  const qualityColor =
    quality.percent >= 88 ? "#71717A" : quality.percent >= 63 ? "#A3A3A3" : "#DC2626";
  const generatedAt = new Date().toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit",
  });
  const details = session.incidentDetails;
  const incidentDetailsHTML = details && [
    details.location,
    details.officerName,
    details.badgeNumber,
    details.agency,
    details.citationNumber,
    details.witnesses,
    details.notes,
  ].some((value) => value?.trim())
    ? `
      <div class="section">
        <div class="section-title"><span class="section-icon">📍</span> Incident Details</div>
        <div class="details-grid">
          ${detailRow("Location", details.location)}
          ${detailRow("Officer Name", details.officerName)}
          ${detailRow("Badge Number", details.badgeNumber)}
          ${detailRow("Agency / Department", details.agency)}
          ${detailRow("Citation / Case Number", details.citationNumber)}
          ${detailRow("Witnesses", details.witnesses)}
          ${detailRow("Additional Notes", details.notes)}
        </div>
      </div>`
    : "";

  const transcriptHTML = session.transcript?.trim()
    ? `<div class="transcript-box">${escHtml(session.transcript)}</div>`
    : `<p class="no-phrases">No live transcript was saved for this session.</p>`;

  const phrasesHTML = session.phrasesDetected.length > 0
    ? session.phrasesDetected.map((p) => `
        <div class="phrase-row">
          <div class="phrase-icon">🎤</div>
          <div class="phrase-content">
            <div class="phrase-text">"${escHtml(p.phrase)}"</div>
            <div class="phrase-guidance">${escHtml(p.guidance)}</div>
          </div>
        </div>`).join("")
    : `<p class="no-phrases">No phrases were auto-detected in this session.</p>`;

  const actionPlanHTML = `
    <div class="section">
      <div class="section-title"><span class="section-icon">✅</span> Post-Stop Action Plan</div>
      <ol class="action-list">
        ${getPostStopActionPlan(session).map((item) => `<li>${escHtml(item)}</li>`).join("")}
      </ol>
    </div>`;

  const qualityHTML = `
    <div class="section">
      <div class="section-title"><span class="section-icon">📋</span> Report Quality</div>
      <div class="quality-box">
        <div class="quality-top">
          <div>
            <div class="quality-label">${escHtml(quality.label)}</div>
            <div class="quality-summary">${escHtml(quality.summary)}</div>
          </div>
          <div class="quality-percent" style="color: ${qualityColor};">${quality.percent}%</div>
        </div>
        <div class="quality-progress">
          <div class="quality-fill" style="width: ${quality.percent}%; background: ${qualityColor};"></div>
        </div>
        ${quality.missing.length > 0 ? `
          <div class="quality-missing">
            Add next: ${escHtml(quality.missing.slice(0, 5).map((item) => item.label).join(", "))}${quality.missing.length > 5 ? ` +${quality.missing.length - 5} more` : ""}
          </div>` : ""}
        <div class="quality-list">
          ${quality.items.map((item) => `
            <div class="quality-item">
              <span class="quality-check" style="color: ${item.complete ? "#71717A" : "#A3A3A3"};">${item.complete ? "✓" : "○"}</span>
              <span class="quality-item-label">${escHtml(item.label)}</span>
              <span class="quality-priority">${item.priority === "required" ? "Core" : "Helpful"}</span>
              ${item.complete ? "" : `<div class="quality-item-detail">${escHtml(item.detail)}</div>`}
            </div>`).join("")}
        </div>
      </div>
    </div>`;

  const analysisHTML = analysis ? `
    <div class="section">
      <div class="section-title">
        <span class="section-icon">⚡</span> AI Legal Analysis
        <span class="analysis-date">${formatSessionDate(analysis.analyzedAt)}</span>
      </div>

      <div class="severity-row" style="background: ${severityColor(analysis.severity)}18; border-left: 4px solid ${severityColor(analysis.severity)};">
        <span class="severity-label" style="color: ${severityColor(analysis.severity)};">
          ${analysis.severity.toUpperCase()} RISK
        </span>
      </div>

      <div class="lawyer-box ${analysis.shouldContactLawyer ? "lawyer-yes" : "lawyer-no"}">
        <div class="lawyer-icon">${analysis.shouldContactLawyer ? "⚖️" : "✅"}</div>
        <div>
          <div class="lawyer-title" style="color: ${analysis.shouldContactLawyer ? "#DC2626" : "#71717A"}">
            ${analysis.shouldContactLawyer ? "You Should Contact a Lawyer" : "No Lawyer Needed"}
          </div>
          ${analysis.shouldContactLawyer && analysis.lawyerType !== "none"
            ? `<div class="lawyer-type">Recommended: ${escHtml(analysis.lawyerType)}</div>`
            : ""}
        </div>
      </div>

      <div class="urgency-badge" style="background: ${urgencyColor(analysis.urgency)}12; border: 1px solid ${urgencyColor(analysis.urgency)}44; color: ${urgencyColor(analysis.urgency)};">
        ${urgencyLabel(analysis.urgency)}
      </div>

      <div class="summary-text">${escHtml(analysis.summary)}</div>

      ${analysis.keyFindings.length > 0 ? `
        <div class="findings-label">KEY FINDINGS</div>
        <ul class="findings-list">
          ${analysis.keyFindings.map((f) => `<li>${escHtml(f)}</li>`).join("")}
        </ul>` : ""}

      <div class="recommendation-box">
        <div class="rec-label">RECOMMENDATION</div>
        <div class="rec-text">${escHtml(analysis.recommendation)}</div>
      </div>
    </div>` : `
    <div class="section no-analysis">
      <p>No AI analysis has been run for this session. Open the session in Citizen Shield and tap <strong>Analyze with AI</strong> to generate a legal assessment.</p>
    </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Citizen Shield — Encounter Report</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; background: #fff; color: #181818; font-size: 14px; line-height: 1.5; }

  .header { background: #000000; color: #fff; padding: 32px 40px 24px; }
  .header-top { display: flex; justify-content: space-between; align-items: flex-start; }
  .app-name { font-size: 26px; font-weight: 800; letter-spacing: -0.5px; color: #fff; }
  .app-tagline { font-size: 12px; color: #A3A3A3; margin-top: 2px; letter-spacing: 0.5px; }
  .report-label { font-size: 11px; color: #71717A; background: #18181B; padding: 4px 10px; border-radius: 6px; letter-spacing: 1px; font-weight: 600; }
  .header-divider { border: none; border-top: 1px solid #18181B; margin: 16px 0; }
  .header-meta { display: flex; gap: 24px; flex-wrap: wrap; }
  .meta-item { }
  .meta-label { font-size: 10px; color: #737373; font-weight: 600; letter-spacing: 0.8px; text-transform: uppercase; }
  .meta-value { font-size: 14px; color: #D4D4D4; font-weight: 500; margin-top: 2px; }

  .content { padding: 28px 40px; }

  .section { margin-bottom: 28px; }
  .section-title {
    font-size: 13px; font-weight: 700; color: #18181B;
    letter-spacing: 0.5px; text-transform: uppercase;
    border-bottom: 2px solid #E5E5E5; padding-bottom: 8px; margin-bottom: 16px;
    display: flex; align-items: center; gap: 6px;
  }
  .section-icon { font-size: 14px; }
  .analysis-date { margin-left: auto; font-size: 11px; color: #A3A3A3; font-weight: 400; text-transform: none; letter-spacing: 0; }

  .phrase-row { display: flex; gap: 12px; margin-bottom: 12px; align-items: flex-start; }
  .phrase-icon { font-size: 16px; margin-top: 2px; flex-shrink: 0; }
  .phrase-content { flex: 1; background: #FAFAFA; border-radius: 8px; padding: 10px 12px; border: 1px solid #E5E5E5; }
  .phrase-text { font-size: 14px; font-weight: 600; color: #18181B; margin-bottom: 4px; }
  .phrase-guidance { font-size: 12px; color: #737373; line-height: 1.5; }
  .no-phrases { color: #A3A3A3; font-style: italic; font-size: 13px; }
  .transcript-box { background: #FAFAFA; border: 1px solid #E5E5E5; border-radius: 10px; padding: 14px; color: #3F3F46; white-space: pre-wrap; font-size: 12px; line-height: 1.6; }
  .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .detail-row { background: #FAFAFA; border: 1px solid #E5E5E5; border-radius: 8px; padding: 10px 12px; }
  .detail-label { font-size: 10px; font-weight: 700; color: #737373; text-transform: uppercase; letter-spacing: 0.7px; margin-bottom: 3px; }
  .detail-value { font-size: 13px; color: #18181B; line-height: 1.45; white-space: pre-wrap; }
  .quality-box { background: #FAFAFA; border: 1px solid #E5E5E5; border-radius: 10px; padding: 14px; }
  .quality-top { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; margin-bottom: 10px; }
  .quality-label { font-size: 15px; font-weight: 800; color: #18181B; margin-bottom: 3px; }
  .quality-summary { font-size: 12px; color: #737373; line-height: 1.5; }
  .quality-percent { font-size: 24px; font-weight: 800; }
  .quality-progress { height: 8px; border-radius: 999px; background: #E5E5E5; overflow: hidden; margin-bottom: 12px; }
  .quality-fill { height: 100%; border-radius: 999px; }
  .quality-missing { background: #FEF2F2; border: 1px solid #FECACA; color: #991B1B; padding: 9px 10px; border-radius: 8px; font-size: 12px; font-weight: 600; margin-bottom: 10px; }
  .quality-list { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .quality-item { background: #fff; border: 1px solid #E5E5E5; border-radius: 8px; padding: 8px 10px; font-size: 12px; }
  .quality-check { font-size: 13px; font-weight: 800; margin-right: 5px; }
  .quality-item-label { color: #18181B; font-weight: 700; }
  .quality-priority { float: right; color: #737373; font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.7px; margin-top: 2px; }
  .quality-item-detail { color: #737373; font-size: 11px; line-height: 1.4; margin-top: 4px; padding-left: 18px; clear: both; }

  .severity-row { padding: 10px 14px; border-radius: 8px; margin-bottom: 12px; }
  .severity-label { font-size: 13px; font-weight: 700; }

  .lawyer-box { display: flex; gap: 12px; align-items: flex-start; padding: 14px; border-radius: 10px; margin-bottom: 12px; }
  .lawyer-yes { background: #FEF2F2; border: 1px solid #FECACA; }
  .lawyer-no { background: #F4F4F5; border: 1px solid #D4D4D8; }
  .lawyer-icon { font-size: 22px; flex-shrink: 0; }
  .lawyer-title { font-size: 15px; font-weight: 700; }
  .lawyer-type { font-size: 12px; color: #737373; margin-top: 3px; }

  .urgency-badge { padding: 10px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; margin-bottom: 12px; display: inline-block; }

  .summary-text { font-size: 14px; color: #3F3F46; line-height: 1.6; margin-bottom: 16px; }

  .findings-label { font-size: 10px; font-weight: 700; letter-spacing: 1px; color: #737373; text-transform: uppercase; margin-bottom: 8px; }
  .findings-list { padding-left: 18px; margin-bottom: 16px; }
  .findings-list li { font-size: 13px; color: #3F3F46; line-height: 1.5; margin-bottom: 6px; }

  .recommendation-box { background: #FEF2F2; border: 1px solid #FECACA; border-radius: 10px; padding: 14px; }
  .rec-label { font-size: 10px; font-weight: 700; letter-spacing: 1px; color: #EF4444; text-transform: uppercase; margin-bottom: 6px; }
  .rec-text { font-size: 14px; color: #181818; line-height: 1.6; }
  .action-list { padding-left: 22px; background: #FAFAFA; border: 1px solid #E5E5E5; border-radius: 10px; padding-top: 14px; padding-right: 14px; padding-bottom: 10px; }
  .action-list li { font-size: 13px; color: #3F3F46; line-height: 1.55; margin-bottom: 8px; padding-left: 4px; }

  .no-analysis { background: #FAFAFA; border: 1px solid #E5E5E5; border-radius: 10px; padding: 16px; color: #737373; font-size: 13px; line-height: 1.6; }

  .footer { border-top: 1px solid #E5E5E5; padding: 20px 40px; background: #FAFAFA; }
  .disclaimer { font-size: 11px; color: #A3A3A3; line-height: 1.6; }
  .disclaimer strong { color: #737373; }
  .footer-bottom { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; }
  .generated-by { font-size: 11px; color: #D4D4D4; }
  .generated-at { font-size: 11px; color: #D4D4D4; }

  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>

<div class="header">
  <div class="header-top">
    <div>
      <div class="app-name">Citizen Shield</div>
      <div class="app-tagline">KNOW YOUR RIGHTS</div>
    </div>
    <div class="report-label">ENCOUNTER REPORT</div>
  </div>
  <hr class="header-divider" />
  <div class="header-meta">
    <div class="meta-item">
      <div class="meta-label">Date &amp; Time</div>
      <div class="meta-value">${formatSessionDate(session.startedAt)}</div>
    </div>
    <div class="meta-item">
      <div class="meta-label">Duration</div>
      <div class="meta-value">${formatDuration(session.duration)}</div>
    </div>
    <div class="meta-item">
      <div class="meta-label">Phrases Detected</div>
      <div class="meta-value">${session.phrasesDetected.length}</div>
    </div>
    <div class="meta-item">
      <div class="meta-label">AI Analysis</div>
      <div class="meta-value">${analysis ? analysis.severity.charAt(0).toUpperCase() + analysis.severity.slice(1) + " Risk" : "Not analyzed"}</div>
    </div>
  </div>
</div>

<div class="content">
  ${qualityHTML}

  ${incidentDetailsHTML}

  <div class="section">
    <div class="section-title"><span class="section-icon">📝</span> Live Transcript</div>
    ${transcriptHTML}
  </div>

  <div class="section">
    <div class="section-title"><span class="section-icon">🎤</span> Phrases Detected During Encounter</div>
    ${phrasesHTML}
  </div>

  ${analysisHTML}

  ${actionPlanHTML}
</div>

<div class="footer">
  <div class="disclaimer">
    <strong>Legal Disclaimer:</strong> This report was generated by the Citizen Shield mobile app and is intended for informational purposes only. It does not constitute legal advice and should not be relied upon as a substitute for consultation with a qualified attorney. AI-generated analysis may not reflect the specific laws of your jurisdiction. Always consult a licensed attorney for legal advice regarding your specific situation.
  </div>
  <div class="footer-bottom">
    <div class="generated-by">Generated by Citizen Shield</div>
    <div class="generated-at">${generatedAt}</div>
  </div>
</div>

</body>
</html>`;
}

function escHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function exportSessionAsPDF(session: SavedSession): Promise<void> {
  const html = generateHTML(session);
  const dateStr = new Date(session.startedAt)
    .toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    .replace(/,\s*/g, "-")
    .replace(/\s/g, "-");
  const filename = `Citizen Shield-Report-${dateStr}.pdf`;

  if (Platform.OS === "web") {
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    }
    return;
  }

  const { uri } = await Print.printToFileAsync({ html, base64: false });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: "application/pdf",
      dialogTitle: "Share Encounter Report",
      UTI: "com.adobe.pdf",
    });
  } else {
    await Print.printAsync({ html });
  }
}
