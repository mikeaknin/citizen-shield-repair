import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PremiumScreen } from "@/components/PremiumScreen";
import { PasscodeSetupModal } from "@/components/PasscodeSetupModal";
import { useApp } from "@/context/AppContext";
import { usePasscode } from "@/context/PasscodeContext";
import {
  AnalysisResult,
  SavedSession,
  analyzeSession,
  formatDuration,
  formatSessionDate,
  getPostStopActionPlan,
  getReportQualityScore,
  updateSessionAnalysis,
  updateSessionDetails,
} from "@/data/sessionStorage";
import { useColors } from "@/hooks/useColors";
import { exportSessionAsPDF } from "@/services/pdfExport";

function SeverityBadge({ severity }: { severity: AnalysisResult["severity"] }) {
  const colors = useColors();
  const config = {
    low: { color: colors.success, label: "Low Risk" },
    medium: { color: colors.warning, label: "Medium Risk" },
    high: { color: colors.accent, label: "High Risk" },
  }[severity];
  return (
    <View style={[styles.badge, { backgroundColor: config.color + "22" }]}>
      <View style={[styles.badgeDot, { backgroundColor: config.color }]} />
      <Text style={[styles.badgeText, { color: config.color }]}>{config.label}</Text>
    </View>
  );
}

function UrgencyBadge({ urgency }: { urgency: AnalysisResult["urgency"] }) {
  const colors = useColors();
  const config = {
    immediate: { color: colors.accent, label: "Contact Lawyer Immediately" },
    soon: { color: colors.warning, label: "Contact Lawyer Soon" },
    optional: { color: colors.primary, label: "Optional Consultation" },
    none: { color: colors.success, label: "No Legal Action Needed" },
  }[urgency];
  return (
    <View style={[styles.urgencyBadge, { backgroundColor: config.color + "18", borderColor: config.color + "44" }]}>
      <Feather
        name={urgency === "none" ? "check-circle" : urgency === "immediate" ? "alert-octagon" : "alert-circle"}
        size={14}
        color={config.color}
      />
      <Text style={[styles.urgencyText, { color: config.color }]}>{config.label}</Text>
    </View>
  );
}

function AnalysisCard({ analysis }: { analysis: AnalysisResult }) {
  const colors = useColors();
  return (
    <View style={[styles.analysisCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
      <View style={styles.analysisHeader}>
        <View style={[styles.aiLabel, { backgroundColor: colors.primary + "18" }]}>
          <Feather name="zap" size={12} color={colors.primary} />
          <Text style={[styles.aiLabelText, { color: colors.primary }]}>AI LEGAL ANALYSIS</Text>
        </View>
        <Text style={[styles.analysisDate, { color: colors.mutedForeground }]}>
          {formatSessionDate(analysis.analyzedAt)}
        </Text>
      </View>

      <SeverityBadge severity={analysis.severity} />

      <View style={[styles.lawyerRow, {
        backgroundColor: analysis.shouldContactLawyer ? colors.accent + "12" : colors.success + "12",
        borderColor: analysis.shouldContactLawyer ? colors.accent + "33" : colors.success + "33",
      }]}>
        <Feather
          name={analysis.shouldContactLawyer ? "briefcase" : "check-circle"}
          size={18}
          color={analysis.shouldContactLawyer ? colors.accent : colors.success}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.lawyerTitle, { color: analysis.shouldContactLawyer ? colors.accent : colors.success }]}>
            {analysis.shouldContactLawyer ? "You Should Contact a Lawyer" : "No Lawyer Needed"}
          </Text>
          {analysis.shouldContactLawyer && analysis.lawyerType !== "none" && (
            <Text style={[styles.lawyerType, { color: colors.mutedForeground }]}>
              Recommended: {analysis.lawyerType}
            </Text>
          )}
        </View>
      </View>

      <UrgencyBadge urgency={analysis.urgency} />

      <Text style={[styles.summaryText, { color: colors.foreground }]}>{analysis.summary}</Text>

      {analysis.keyFindings.length > 0 && (
        <View>
          <Text style={[styles.findingsLabel, { color: colors.mutedForeground }]}>KEY FINDINGS</Text>
          {analysis.keyFindings.map((f, i) => (
            <View key={i} style={styles.findingRow}>
              <View style={[styles.findingDot, { backgroundColor: colors.primary }]} />
              <Text style={[styles.findingText, { color: colors.foreground }]}>{f}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={[styles.recommendationBox, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "33" }]}>
        <Text style={[styles.recommendationLabel, { color: colors.primary }]}>RECOMMENDATION</Text>
        <Text style={[styles.recommendationText, { color: colors.foreground }]}>{analysis.recommendation}</Text>
      </View>
    </View>
  );
}

function ActionPlanCard({ session }: { session: SavedSession }) {
  const colors = useColors();
  const plan = getPostStopActionPlan(session);

  return (
    <View style={[styles.actionPlanCard, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
      <View style={styles.actionPlanHeader}>
        <View style={[styles.actionPlanIcon, { backgroundColor: colors.primary + "18" }]}>
          <Feather name="list" size={15} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.actionPlanTitle, { color: colors.foreground }]}>Post-Stop Action Plan</Text>
          <Text style={[styles.actionPlanSub, { color: colors.mutedForeground }]}>
            Calm next steps for preserving the report and deciding follow-up.
          </Text>
        </View>
      </View>

      {plan.map((item, index) => (
        <View key={item} style={styles.actionPlanRow}>
          <View style={[styles.actionPlanNumber, { backgroundColor: colors.primary }]}>
            <Text style={styles.actionPlanNumberText}>{index + 1}</Text>
          </View>
          <Text style={[styles.actionPlanText, { color: colors.foreground }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

function ReportQualityCard({ session }: { session: SavedSession }) {
  const colors = useColors();
  const quality = getReportQualityScore(session);
  const scoreColor =
    quality.percent >= 88
      ? colors.success
      : quality.percent >= 63
        ? colors.warning
        : colors.accent;
  const requiredMissing = quality.missing.filter((item) => item.priority === "required");
  const missingLabels = quality.missing.slice(0, 4).map((item) => item.label).join(", ");

  return (
    <View style={[styles.qualityCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
      <View style={styles.qualityHeader}>
        <View style={[styles.qualityIcon, { backgroundColor: scoreColor + "18" }]}>
          <Feather name="clipboard" size={15} color={scoreColor} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.qualityTitle, { color: colors.foreground }]}>Report Quality</Text>
          <Text style={[styles.qualityScoreText, { color: scoreColor }]}>{quality.label}</Text>
        </View>
        <Text style={[styles.qualityPercent, { color: scoreColor }]}>{quality.percent}%</Text>
      </View>

      <View style={[styles.qualityProgressTrack, { backgroundColor: colors.muted }]}>
        <View
          style={[
            styles.qualityProgressFill,
            { backgroundColor: scoreColor, width: `${quality.percent}%` },
          ]}
        />
      </View>

      <Text style={[styles.qualitySummary, { color: colors.mutedForeground }]}>{quality.summary}</Text>

      {quality.missing.length > 0 && (
        <View
          style={[
            styles.qualityMissingBox,
            {
              backgroundColor: requiredMissing.length > 0 ? colors.accent + "10" : colors.warning + "10",
              borderColor: requiredMissing.length > 0 ? colors.accent + "30" : colors.warning + "30",
            },
          ]}
        >
          <Feather
            name={requiredMissing.length > 0 ? "alert-circle" : "info"}
            size={14}
            color={requiredMissing.length > 0 ? colors.accent : colors.warning}
          />
          <Text style={[styles.qualityMissingText, { color: colors.foreground }]}>
            Add next: {missingLabels}{quality.missing.length > 4 ? ` +${quality.missing.length - 4} more` : ""}
          </Text>
        </View>
      )}

      <View style={styles.qualityList}>
        {quality.items.map((item) => (
          <View key={item.id} style={[styles.qualityItem, { borderColor: colors.border }]}>
            <Feather
              name={item.complete ? "check-circle" : "circle"}
              size={14}
              color={item.complete ? colors.success : colors.mutedForeground}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.qualityItemText, { color: colors.foreground }]}>
                {item.label}
              </Text>
              {!item.complete && (
                <Text style={[styles.qualityItemDetail, { color: colors.mutedForeground }]}>
                  {item.detail}
                </Text>
              )}
            </View>
            <Text
              style={[
                styles.qualityPriority,
                { color: item.priority === "required" ? colors.accent : colors.mutedForeground },
              ]}
            >
              {item.priority === "required" ? "Core" : "Helpful"}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function IncidentDetailsEditor({
  session,
  onSaved,
}: {
  session: SavedSession;
  onSaved: () => void | Promise<void>;
}) {
  const colors = useColors();
  const [saving, setSaving] = useState(false);
  const [details, setDetails] = useState({
    location: session.incidentDetails?.location ?? "",
    officerName: session.incidentDetails?.officerName ?? "",
    badgeNumber: session.incidentDetails?.badgeNumber ?? "",
    agency: session.incidentDetails?.agency ?? "",
    citationNumber: session.incidentDetails?.citationNumber ?? "",
    witnesses: session.incidentDetails?.witnesses ?? "",
    notes: session.incidentDetails?.notes ?? "",
  });

  const updateField = (key: keyof typeof details, value: string) => {
    setDetails((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await updateSessionDetails(session.id, details);
      await onSaved();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = [
    styles.detailInput,
    {
      backgroundColor: colors.background,
      borderColor: colors.border,
      color: colors.foreground,
    },
  ];

  const placeholderColor = colors.mutedForeground;

  return (
    <View style={[styles.detailsCard, { backgroundColor: colors.muted, borderColor: colors.border }]}>
      <View style={styles.detailsHeader}>
        <View style={[styles.detailsIcon, { backgroundColor: colors.primary + "18" }]}>
          <Feather name="edit-3" size={14} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.detailsTitle, { color: colors.foreground }]}>Incident Details</Text>
          <Text style={[styles.detailsSubtitle, { color: colors.mutedForeground }]}>
            Add facts while they are fresh. These are included in analysis and export.
          </Text>
        </View>
      </View>

      <TextInput
        value={details.location}
        onChangeText={(value) => updateField("location", value)}
        placeholder="Location or cross streets"
        placeholderTextColor={placeholderColor}
        style={inputStyle}
      />
      <View style={styles.detailRow}>
        <TextInput
          value={details.officerName}
          onChangeText={(value) => updateField("officerName", value)}
          placeholder="Officer name"
          placeholderTextColor={placeholderColor}
          style={[inputStyle, styles.detailHalfInput]}
        />
        <TextInput
          value={details.badgeNumber}
          onChangeText={(value) => updateField("badgeNumber", value)}
          placeholder="Badge #"
          placeholderTextColor={placeholderColor}
          style={[inputStyle, styles.detailHalfInput]}
        />
      </View>
      <View style={styles.detailRow}>
        <TextInput
          value={details.agency}
          onChangeText={(value) => updateField("agency", value)}
          placeholder="Agency / department"
          placeholderTextColor={placeholderColor}
          style={[inputStyle, styles.detailHalfInput]}
        />
        <TextInput
          value={details.citationNumber}
          onChangeText={(value) => updateField("citationNumber", value)}
          placeholder="Citation / case #"
          placeholderTextColor={placeholderColor}
          style={[inputStyle, styles.detailHalfInput]}
        />
      </View>
      <TextInput
        value={details.witnesses}
        onChangeText={(value) => updateField("witnesses", value)}
        placeholder="Witness names or contact notes"
        placeholderTextColor={placeholderColor}
        style={inputStyle}
      />
      <TextInput
        value={details.notes}
        onChangeText={(value) => updateField("notes", value)}
        placeholder="What happened? Injuries, search, citation, vehicle tow, anything important."
        placeholderTextColor={placeholderColor}
        style={[inputStyle, styles.detailNotesInput]}
        multiline
        textAlignVertical="top"
      />

      <TouchableOpacity
        onPress={handleSave}
        disabled={saving}
        style={[
          styles.saveDetailsBtn,
          {
            backgroundColor: saving ? colors.card : colors.primary,
            borderColor: saving ? colors.border : colors.primary,
          },
        ]}
        activeOpacity={0.85}
      >
        {saving ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Feather name="save" size={15} color="#fff" />
        )}
        <Text style={[styles.saveDetailsText, { color: saving ? colors.primary : "#fff" }]}>
          {saving ? "Saving Details..." : "Save Details to Report"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function SessionCard({
  session,
  onRefresh,
  onDelete,
}: {
  session: SavedSession;
  onRefresh: (id?: string, analysis?: AnalysisResult) => void;
  onDelete: (id: string) => void;
}) {
  const colors = useColors();
  const [expanded, setExpanded] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleAnalyze = useCallback(async () => {
    setAnalyzing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const result = await analyzeSession(session);
      await updateSessionAnalysis(session.id, result);
      onRefresh(session.id, result);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      Alert.alert(
        "Analysis Failed",
        err.message ?? "Could not analyze session. Make sure the API server is running.",
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setAnalyzing(false);
    }
  }, [session, onRefresh]);

  const handleExportPDF = useCallback(async () => {
    setExporting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await exportSessionAsPDF(session);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      Alert.alert("Export Failed", err.message ?? "Could not generate PDF. Please try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setExporting(false);
    }
  }, [session]);

  const handleDelete = () => {
    Alert.alert("Delete Session", "Remove this session from history?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => onDelete(session.id) },
    ]);
  };

  return (
    <View style={[styles.sessionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <TouchableOpacity onPress={() => setExpanded(!expanded)} activeOpacity={0.8}>
        <View style={styles.sessionHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sessionDate, { color: colors.foreground }]}>
              {formatSessionDate(session.startedAt)}
            </Text>
            <View style={styles.sessionMeta}>
              <View style={[styles.metaChip, { backgroundColor: colors.muted }]}>
                <Feather name="clock" size={11} color={colors.mutedForeground} />
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                  {formatDuration(session.duration)}
                </Text>
              </View>
              <View style={[styles.metaChip, { backgroundColor: colors.muted }]}>
                <Feather name="zap" size={11} color={colors.mutedForeground} />
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                  {session.phrasesDetected.length} phrase{session.phrasesDetected.length !== 1 ? "s" : ""}
                </Text>
              </View>
              {session.analysis && (
                <SeverityBadge severity={session.analysis.severity} />
              )}
            </View>
          </View>
          <View style={styles.sessionHeaderRight}>
            <TouchableOpacity onPress={handleDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Feather name="trash-2" size={15} color={colors.mutedForeground} />
            </TouchableOpacity>
            <Feather
              name={expanded ? "chevron-up" : "chevron-down"}
              size={18}
              color={colors.mutedForeground}
            />
          </View>
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.sessionBody}>
          <ReportQualityCard session={session} />

          <IncidentDetailsEditor session={session} onSaved={() => onRefresh()} />

          {!!session.transcript?.trim() && (
            <View style={[styles.transcriptSection, { borderColor: colors.border, backgroundColor: colors.muted }]}>
              <Text style={[styles.phrasesSectionLabel, { color: colors.mutedForeground }]}>LIVE TRANSCRIPT</Text>
              <Text style={[styles.transcriptText, { color: colors.foreground }]}>{session.transcript}</Text>
            </View>
          )}

          {session.phrasesDetected.length > 0 && (
            <View style={[styles.phrasesSection, { borderColor: colors.border }]}>
              <Text style={[styles.phrasesSectionLabel, { color: colors.mutedForeground }]}>
                DETECTED DURING SESSION
              </Text>
              {session.phrasesDetected.map((p) => (
                <View key={p.id} style={[styles.phraseRow, { borderColor: colors.border }]}>
                  <View style={[styles.phraseIcon, { backgroundColor: colors.primary + "18" }]}>
                    <Feather name="mic" size={12} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.phraseText, { color: colors.foreground }]}>"{p.phrase}"</Text>
                    <Text style={[styles.phraseGuidance, { color: colors.mutedForeground }]} numberOfLines={2}>
                      {p.guidance}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {session.phrasesDetected.length === 0 && (
            <View style={[styles.noPhrasesBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Text style={[styles.noPhrasesText, { color: colors.mutedForeground }]}>
                No phrases were auto-detected in this session.
              </Text>
            </View>
          )}

          {session.analysis ? (
            <>
              <AnalysisCard analysis={session.analysis} />
              <ActionPlanCard session={session} />
              <TouchableOpacity
                onPress={handleExportPDF}
                disabled={exporting}
                style={[styles.shareBtn, {
                  backgroundColor: exporting ? colors.muted : colors.card,
                  borderColor: colors.border,
                }]}
                activeOpacity={0.8}
              >
                {exporting ? (
                  <>
                    <ActivityIndicator size="small" color={colors.mutedForeground} />
                    <Text style={[styles.shareBtnText, { color: colors.mutedForeground }]}>
                      Generating PDF…
                    </Text>
                  </>
                ) : (
                  <>
                    <Feather name="share-2" size={15} color={colors.primary} />
                    <Text style={[styles.shareBtnText, { color: colors.primary }]}>
                      Share Report as PDF
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                onPress={handleAnalyze}
                disabled={analyzing}
                style={[styles.analyzeBtn, {
                  backgroundColor: analyzing ? colors.muted : colors.primary,
                  borderColor: colors.primary,
                }]}
                activeOpacity={0.8}
              >
                {analyzing ? (
                  <>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text style={[styles.analyzeBtnText, { color: colors.primary }]}>Analyzing with AI...</Text>
                  </>
                ) : (
                  <>
                    <Feather name="zap" size={16} color="#fff" />
                    <Text style={[styles.analyzeBtnText, { color: "#fff" }]}>
                      Analyze with AI — Should I Contact a Lawyer?
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleExportPDF}
                disabled={exporting}
                style={[styles.shareBtn, {
                  backgroundColor: exporting ? colors.muted : colors.card,
                  borderColor: colors.border,
                }]}
                activeOpacity={0.8}
              >
                {exporting ? (
                  <>
                    <ActivityIndicator size="small" color={colors.mutedForeground} />
                    <Text style={[styles.shareBtnText, { color: colors.mutedForeground }]}>
                      Generating PDF…
                    </Text>
                  </>
                ) : (
                  <>
                    <Feather name="share-2" size={15} color={colors.mutedForeground} />
                    <Text style={[styles.shareBtnText, { color: colors.mutedForeground }]}>
                      Share Raw Report (no AI analysis)
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
    </View>
  );
}

export default function HistoryScreen() {
  const { savedSessions, removeSession, removeAllSessions, refreshSessions } = useApp();
  const { hasPasscode } = usePasscode();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;
  const latestSession = savedSessions[0];

  const [passcodeFlow, setPasscodeFlow] = useState<"setup" | "change" | "remove" | null>(null);
  const [analyzingLatest, setAnalyzingLatest] = useState(false);

  const handleRefresh = useCallback(
    (_id?: string, _analysis?: AnalysisResult) => {
      refreshSessions();
    },
    [refreshSessions],
  );

  const handleAnalyzeLatest = useCallback(async () => {
    if (!latestSession) return;

    setAnalyzingLatest(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const result = await analyzeSession(latestSession);
      await updateSessionAnalysis(latestSession.id, result);
      await refreshSessions();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      Alert.alert(
        "Analysis Failed",
        err.message ?? "Could not analyze the latest session. The app will use fallback analysis if the API is unavailable.",
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setAnalyzingLatest(false);
    }
  }, [latestSession, refreshSessions]);

  const openPasscodeSettings = () => {
    Alert.alert(
      hasPasscode ? "Passcode Lock" : "Set Up Passcode",
      hasPasscode
        ? "Your session history is protected. What would you like to do?"
        : "Add a 4-digit passcode to protect your session history and contacts.",
      hasPasscode
        ? [
            { text: "Cancel", style: "cancel" },
            { text: "Change Passcode", onPress: () => setPasscodeFlow("change") },
            { text: "Remove Passcode", style: "destructive", onPress: () => setPasscodeFlow("remove") },
          ]
        : [
            { text: "Cancel", style: "cancel" },
            { text: "Set Passcode", onPress: () => setPasscodeFlow("setup") },
          ],
    );
  };

  const confirmDeleteAll = () => {
    Alert.alert(
      "Delete All Sessions",
      "This removes every saved encounter, transcript, incident detail, AI analysis, and report entry from this device/browser. Export anything important first.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete All",
          style: "destructive",
          onPress: async () => {
            await removeAllSessions();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ],
    );
  };

  return (
    <PremiumScreen>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Session History</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            {savedSessions.length} encounter{savedSessions.length !== 1 ? "s" : ""} recorded
          </Text>
        </View>
        <TouchableOpacity
          onPress={openPasscodeSettings}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={[
            styles.lockBtn,
            { backgroundColor: hasPasscode ? colors.primary + "18" : colors.muted },
          ]}
        >
          <Feather
            name={hasPasscode ? "lock" : "unlock"}
            size={15}
            color={hasPasscode ? colors.primary : colors.mutedForeground}
          />
        </TouchableOpacity>
      </View>

      {passcodeFlow && (
        <PasscodeSetupModal
          visible={true}
          flow={passcodeFlow}
          onClose={() => setPasscodeFlow(null)}
        />
      )}

      {savedSessions.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.primary + "18" }]}>
            <Feather name="clock" size={36} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Sessions Yet</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Activate monitoring from the Monitor tab. Sessions are saved automatically when you deactivate.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 40 + bottomPad }]}
          showsVerticalScrollIndicator={false}
        >
          {latestSession && (
            <View style={[styles.latestCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.latestHeader}>
                <View style={[styles.latestIcon, { backgroundColor: colors.primary + "18" }]}>
                  <Feather name="zap" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.latestTitle, { color: colors.foreground }]}>
                    Analyze Latest Recording
                  </Text>
                  <Text style={[styles.latestMeta, { color: colors.mutedForeground }]}>
                    {formatSessionDate(latestSession.startedAt)} · {formatDuration(latestSession.duration)}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={handleAnalyzeLatest}
                disabled={analyzingLatest}
                style={[
                  styles.latestAnalyzeBtn,
                  {
                    backgroundColor: analyzingLatest ? colors.muted : colors.primary,
                    borderColor: analyzingLatest ? colors.border : colors.primary,
                  },
                ]}
                activeOpacity={0.85}
              >
                {analyzingLatest ? (
                  <>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text style={[styles.latestAnalyzeText, { color: colors.primary }]}>
                      Analyzing latest recording...
                    </Text>
                  </>
                ) : (
                  <>
                    <Feather name="briefcase" size={16} color="#fff" />
                    <Text style={[styles.latestAnalyzeText, { color: "#fff" }]}>
                      Analyze with AI: Should I Contact a Lawyer?
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {latestSession.analysis && (
                <AnalysisCard analysis={latestSession.analysis} />
              )}
            </View>
          )}

          <View style={[styles.aiNote, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}>
            <Feather name="file-text" size={14} color={colors.primary} />
            <Text style={[styles.aiNoteText, { color: colors.mutedForeground }]}>
              Use the latest-recording button above or expand any session to{" "}
              <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>analyze with AI</Text>
              {" "}and{" "}
              <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>export a PDF report</Text>
              {" "}to share with your lawyer.
            </Text>
          </View>

          <View style={[styles.privacyNote, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.privacyNoteIcon, { backgroundColor: colors.accent + "14" }]}>
              <Feather name="trash-2" size={14} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.privacyNoteTitle, { color: colors.foreground }]}>Sensitive data control</Text>
              <Text style={[styles.privacyNoteText, { color: colors.mutedForeground }]}>
                Delete saved sessions from this device/browser anytime. Export reports you need before deleting.
              </Text>
            </View>
            <TouchableOpacity
              onPress={confirmDeleteAll}
              style={[styles.deleteAllBtn, { borderColor: colors.accent + "55", backgroundColor: colors.accent + "10" }]}
              activeOpacity={0.85}
            >
              <Text style={[styles.deleteAllText, { color: colors.accent }]}>Delete All</Text>
            </TouchableOpacity>
          </View>

          {savedSessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              onRefresh={handleRefresh}
              onDelete={removeSession}
            />
          ))}
        </ScrollView>
      )}
    </PremiumScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  headerCenter: { flex: 1, alignItems: "center", paddingHorizontal: 58 },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold", textAlign: "center" },
  headerSub: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: 3, textAlign: "center" },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, gap: 12 },
  lockBtn: { position: "absolute", right: 20, bottom: 16, width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, gap: 12 },
  emptyIcon: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  aiNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 4,
  },
  aiNoteText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 20 },
  privacyNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 4,
  },
  privacyNoteIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  privacyNoteTitle: { fontSize: 15, fontFamily: "Inter_700Bold" },
  privacyNoteText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18, marginTop: 2 },
  deleteAllBtn: {
    minHeight: 38,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteAllText: { fontSize: 12, fontFamily: "Inter_800ExtraBold", textTransform: "uppercase", letterSpacing: 0.5 },
  latestCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 12 },
  latestHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  latestIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  latestTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  latestMeta: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 3 },
  latestAnalyzeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    minHeight: 52,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  latestAnalyzeText: { fontSize: 15, fontFamily: "Inter_700Bold", flex: 1, textAlign: "center" },
  sessionCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  sessionHeader: { flexDirection: "row", alignItems: "center", gap: 10, padding: 15 },
  sessionDate: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 7 },
  sessionMeta: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  metaText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  sessionHeaderRight: { flexDirection: "row", alignItems: "center", gap: 12 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  sessionBody: { paddingHorizontal: 14, paddingBottom: 14, gap: 12 },
  qualityCard: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 10 },
  qualityHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  qualityIcon: { width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  qualityTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  qualityScoreText: { fontSize: 13, fontFamily: "Inter_700Bold", marginTop: 1 },
  qualityPercent: { fontSize: 20, fontFamily: "Inter_800ExtraBold" },
  qualityProgressTrack: { height: 8, borderRadius: 999, overflow: "hidden" },
  qualityProgressFill: { height: "100%", borderRadius: 999 },
  qualitySummary: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  qualityMissingBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  qualityMissingText: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", lineHeight: 20 },
  qualityList: { gap: 6 },
  qualityItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  qualityItemText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  qualityItemDetail: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17, marginTop: 2 },
  qualityPriority: { fontSize: 11, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.5 },
  detailsCard: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 10 },
  detailsHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  detailsIcon: { width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  detailsTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  detailsSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19, marginTop: 2 },
  detailInput: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  detailRow: { flexDirection: "row", gap: 8 },
  detailHalfInput: { flex: 1 },
  detailNotesInput: { minHeight: 92 },
  saveDetailsBtn: {
    minHeight: 50,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
  saveDetailsText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  transcriptSection: { borderWidth: 1, borderRadius: 10, padding: 12, gap: 8 },
  transcriptText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  phrasesSection: { borderTopWidth: 1, paddingTop: 12, gap: 8 },
  phrasesSectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  phraseRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  phraseIcon: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center", marginTop: 2 },
  phraseText: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 3 },
  phraseGuidance: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  noPhrasesBox: { borderRadius: 10, borderWidth: 1, padding: 12 },
  noPhrasesText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  analyzeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1,
  },
  analyzeBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1, textAlign: "center" },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
  },
  shareBtnText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  analysisCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 12 },
  analysisHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  aiLabel: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  aiLabelText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  analysisDate: { fontSize: 12, fontFamily: "Inter_400Regular" },
  lawyerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  lawyerTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  lawyerType: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  urgencyBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  urgencyText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  summaryText: { fontSize: 16, fontFamily: "Inter_400Regular", lineHeight: 24 },
  findingsLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 8 },
  findingRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 6 },
  findingDot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  findingText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 21 },
  recommendationBox: { borderRadius: 10, borderWidth: 1, padding: 12, gap: 4 },
  recommendationLabel: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 1 },
  recommendationText: { fontSize: 16, fontFamily: "Inter_400Regular", lineHeight: 24 },
  actionPlanCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 12 },
  actionPlanHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  actionPlanIcon: { width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  actionPlanTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  actionPlanSub: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19, marginTop: 2 },
  actionPlanRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  actionPlanNumber: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", marginTop: 1 },
  actionPlanNumberText: { color: "#fff", fontSize: 11, fontFamily: "Inter_700Bold" },
  actionPlanText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
});
