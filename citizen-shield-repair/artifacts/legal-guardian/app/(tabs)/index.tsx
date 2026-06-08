import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { PremiumScreen } from "@/components/PremiumScreen";
import { useApp } from "@/context/AppContext";
import { usePasscode } from "@/context/PasscodeContext";
import {
  CoachingLanguage,
  scenarioCategories,
  Scenario,
  ScenarioCategory,
  getScenarioCopy,
} from "@/data/guidanceData";
import { allStateCodes, getLiveJurisdictionNote } from "@/data/rightsData";
import { useColors } from "@/hooks/useColors";
import { createSpeechRecognition, matchTranscript } from "@/services/speechRecognition";
import { speakGuidance, speakText, stopSpeaking } from "@/services/tts";

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function RecordingDot() {
  const pulse = useRef(new Animated.Value(1)).current;
  const colors = useColors();
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.5, duration: 600, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);
  return (
    <Animated.View style={[styles.recDot, { backgroundColor: colors.accent, transform: [{ scale: pulse }] }]} />
  );
}

function WaveformBars({ listening }: { listening: boolean }) {
  const colors = useColors();
  const bars = [
    useRef(new Animated.Value(4)).current,
    useRef(new Animated.Value(4)).current,
    useRef(new Animated.Value(4)).current,
    useRef(new Animated.Value(4)).current,
    useRef(new Animated.Value(4)).current,
  ];

  useEffect(() => {
    if (!listening) {
      bars.forEach((b) =>
        Animated.timing(b, { toValue: 4, duration: 200, useNativeDriver: false }).start(),
      );
      return;
    }
    const anims = bars.map((b, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 110),
          Animated.timing(b, { toValue: 18 + i * 4, duration: 280 + i * 50, useNativeDriver: false }),
          Animated.timing(b, { toValue: 4, duration: 280 + i * 50, useNativeDriver: false }),
        ]),
      ),
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, [listening]);

  return (
    <View style={styles.waveform}>
      {bars.map((b, i) => (
        <Animated.View key={i} style={[styles.waveBar, { height: b, backgroundColor: colors.success }]} />
      ))}
    </View>
  );
}

function ActivateButton({ onPress, isActive }: { onPress: () => void; isActive: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  const { width } = useWindowDimensions();
  const buttonSize = clamp(width * 0.55, 198, 232);
  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.93, duration: 100, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onPress();
  };
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable onPress={handlePress}>
        <View style={[styles.activateRing, { width: buttonSize + 22, height: buttonSize + 22, borderRadius: (buttonSize + 22) / 2 }]}>
          <LinearGradient
            colors={isActive ? ["#7F1D1D", "#DC2626", "#FB7185"] : ["#991B1B", "#DC2626", "#EF4444"]}
            style={[styles.activateBtn, { width: buttonSize, height: buttonSize, borderRadius: buttonSize / 2 }]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.activateIconShell}>
              <Feather name={isActive ? "mic-off" : "mic"} size={36} color="#fff" />
            </View>
            <Text style={styles.activateBtnText}>{isActive ? "END & SAVE" : "START SHIELD"}</Text>
            <Text style={styles.activateBtnSub}>
              {isActive ? "Close session report" : "Listen + guide in real time"}
            </Text>
          </LinearGradient>
        </View>
      </Pressable>
    </Animated.View>
  );
}

function StopFlowCard() {
  const colors = useColors();
  const steps = [
    { icon: "mic", label: "Listen" },
    { icon: "message-circle", label: "Guide" },
    { icon: "save", label: "Save" },
    { icon: "briefcase", label: "Analyze" },
  ];

  return (
    <View style={[styles.flowCard, { backgroundColor: colors.card + "E6", borderColor: colors.border }]}>
      <View style={styles.flowHeader}>
        <Text style={[styles.flowTitle, { color: colors.foreground }]}>Stop Flow</Text>
        <Text style={[styles.flowTag, { color: colors.success, backgroundColor: colors.success + "16" }]}>AI READY</Text>
      </View>
      <View style={styles.flowStepRow}>
        {steps.map((step, index) => (
          <React.Fragment key={step.label}>
            <View style={styles.flowStep}>
              <View style={[styles.flowStepIcon, { backgroundColor: colors.primary + "18", borderColor: colors.primary + "30" }]}>
                <Feather name={step.icon as any} size={15} color={colors.primary} />
              </View>
              <Text style={[styles.flowStepText, { color: colors.foreground }]}>{step.label}</Text>
            </View>
            {index < steps.length - 1 && <View style={[styles.flowLine, { backgroundColor: colors.border }]} />}
          </React.Fragment>
        ))}
      </View>
      <Text style={[styles.flowText, { color: colors.mutedForeground }]}>
        End a session to unlock lawyer recommendation and exportable incident report.
      </Text>
    </View>
  );
}

function CoachingLanguageCard({
  coachingLanguage,
  onChange,
}: {
  coachingLanguage: CoachingLanguage;
  onChange: (value: CoachingLanguage) => void;
}) {
  const colors = useColors();
  const options: Array<{ label: string; value: CoachingLanguage }> = [
    { label: "English", value: "en" },
    { label: "Español", value: "es" },
  ];

  return (
    <View style={[styles.languageCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.languageHeader}>
        <View>
          <Text style={[styles.sectionMiniLabel, { color: colors.mutedForeground }]}>COACHING LANGUAGE</Text>
          <Text style={[styles.languageTitle, { color: colors.foreground }]}>
            Guidance + voice readout
          </Text>
        </View>
        <Feather name="globe" size={18} color={colors.primary} />
      </View>
      <View style={styles.languageChipRow}>
        {options.map((option) => {
          const selected = coachingLanguage === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              onPress={() => onChange(option.value)}
              style={[
                styles.languageChip,
                {
                  backgroundColor: selected ? colors.primary : colors.muted,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.languageChipText,
                  { color: selected ? "#fff" : colors.foreground },
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={[styles.languageNote, { color: colors.mutedForeground }]}>
        Officer phrase detection stays English. Citizen Shield can coach and read responses in Spanish.
      </Text>
    </View>
  );
}

function CommandCenterHero({
  isActive,
  phraseCount,
  contactCount,
  jurisdiction,
}: {
  isActive: boolean;
  phraseCount: number;
  contactCount: number;
  jurisdiction: string;
}) {
  const colors = useColors();
  const statusColor = isActive ? colors.success : colors.primary;

  return (
    <LinearGradient
      colors={["rgba(239,68,68,0.20)", "rgba(8,8,8,0.92)", "rgba(127,29,29,0.26)"]}
      locations={[0, 0.58, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.commandHero, { borderColor: colors.border }]}
    >
      <View style={styles.commandHeroTop}>
        <Image source={require("@/assets/images/icon.png")} style={styles.commandLogo} />
        <View style={[styles.commandStatus, { backgroundColor: statusColor + "18", borderColor: statusColor + "44" }]}>
          <View style={[styles.commandStatusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.commandStatusText, { color: statusColor }]}>
            {isActive ? "Shield Live" : "Ready"}
          </Text>
        </View>
      </View>
      <Text style={[styles.commandEyebrow, { color: colors.primary }]}>LIVE RIGHTS COACH</Text>
      <Text style={[styles.commandTitle, { color: colors.foreground }]}>Stay calm. Capture facts. Know what to say.</Text>
      <Text style={[styles.commandText, { color: colors.mutedForeground }]}>
        Real-time rights guidance, saved stop history, AI review, lawyer recommendation, and exportable reports.
      </Text>
      <View style={styles.commandMetricRow}>
        <View style={[styles.commandMetric, { backgroundColor: colors.card + "CC", borderColor: colors.border }]}>
          <Text style={[styles.commandMetricValue, { color: colors.foreground }]}>{phraseCount}</Text>
          <Text style={[styles.commandMetricLabel, { color: colors.mutedForeground }]}>Logged</Text>
        </View>
        <View style={[styles.commandMetric, { backgroundColor: colors.card + "CC", borderColor: colors.border }]}>
          <Text style={[styles.commandMetricValue, { color: colors.foreground }]}>{contactCount}</Text>
          <Text style={[styles.commandMetricLabel, { color: colors.mutedForeground }]}>Contacts</Text>
        </View>
        <View style={[styles.commandMetricWide, { backgroundColor: colors.card + "CC", borderColor: colors.border }]}>
          <Text style={[styles.commandMetricValue, { color: colors.foreground }]} numberOfLines={1}>{jurisdiction}</Text>
          <Text style={[styles.commandMetricLabel, { color: colors.mutedForeground }]}>Jurisdiction</Text>
        </View>
      </View>
    </LinearGradient>
  );
}

function GuidanceCard({
  scenario,
  matchedText,
  isAutoDetected,
  ttsEnabled,
  jurisdiction,
  coachingLanguage,
  onClose,
}: {
  scenario: Scenario;
  matchedText: string;
  isAutoDetected: boolean;
  ttsEnabled: boolean;
  jurisdiction: string;
  coachingLanguage: CoachingLanguage;
  onClose: () => void;
}) {
  const colors = useColors();
  const slideAnim = useRef(new Animated.Value(-20)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const copy = getScenarioCopy(scenario, coachingLanguage);
  const jurisdictionNote =
    coachingLanguage === "es"
      ? "Las leyes varían por jurisdicción. Esto es información legal, no asesoría legal."
      : getLiveJurisdictionNote(jurisdiction, scenario.id);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();

    if (ttsEnabled && isAutoDetected) {
      setIsSpeaking(true);
      speakGuidance(scenario, undefined, jurisdictionNote, coachingLanguage);
      const estimate = (copy.guidance.length + copy.canSay.join(" ").length + jurisdictionNote.length) / 14;
      const timer = setTimeout(() => setIsSpeaking(false), estimate * 1000);
      return () => clearTimeout(timer);
    }
  }, [coachingLanguage, isAutoDetected, jurisdictionNote, scenario.id, ttsEnabled]);

  const borderColor =
    scenario.severity === "important"
      ? colors.accent
      : scenario.severity === "caution"
        ? colors.warning
        : colors.primary;

  const handleReadAloud = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      speakGuidance(scenario, undefined, jurisdictionNote, coachingLanguage);
      const estimate = (copy.guidance.length + copy.canSay.join(" ").length + jurisdictionNote.length) / 14;
      setTimeout(() => setIsSpeaking(false), estimate * 1000);
    }
  };

  return (
    <Animated.View style={{ transform: [{ translateY: slideAnim }], opacity: opacityAnim }}>
      <View style={[styles.guidanceCard, { backgroundColor: colors.card, borderLeftColor: borderColor }]}>
        <View style={styles.guidanceHeader}>
          <View style={styles.guidanceHeaderLeft}>
            {isAutoDetected ? (
              <View style={[styles.autoBadge, { backgroundColor: colors.success + "22" }]}>
                <View style={[styles.autoDot, { backgroundColor: colors.success }]} />
                <Text style={[styles.autoText, { color: colors.success }]}>AUTO-DETECTED</Text>
              </View>
            ) : (
              <View style={[styles.autoBadge, { backgroundColor: colors.primary + "22" }]}>
                <Feather name="edit-2" size={10} color={colors.primary} />
                <Text style={[styles.autoText, { color: colors.primary }]}>MANUAL</Text>
              </View>
            )}
            <Text style={[styles.detectedPhrase, { color: colors.mutedForeground }]}>
              Heard: "{matchedText}"
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Feather name="x" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.guidanceTitle, { color: colors.foreground }]}>{scenario.policePhrase}</Text>
        <Text style={[styles.guidanceText, { color: colors.foreground }]}>{copy.guidance}</Text>

        {copy.canSay.length > 0 && (
          <View style={[styles.canSayBox, { backgroundColor: colors.primary + "18" }]}>
            <Text style={[styles.canSayLabel, { color: colors.primary }]}>{copy.canSayLabel}</Text>
            {copy.canSay.map((s, i) => (
              <Text key={i} style={[styles.canSayItem, { color: colors.foreground }]}>
                "{s}"
              </Text>
            ))}
          </View>
        )}

        <View style={[styles.liveJurisdictionBox, { backgroundColor: colors.warning + "12", borderColor: colors.warning + "35" }]}>
          <Feather name="map-pin" size={14} color={colors.warning} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.liveJurisdictionLabel, { color: colors.warning }]}>JURISDICTION NOTE</Text>
            <Text style={[styles.liveJurisdictionText, { color: colors.foreground }]}>{jurisdictionNote}</Text>
          </View>
        </View>

        <View style={styles.guidanceFooter}>
          <Text style={[styles.legalBasis, { color: colors.mutedForeground, flex: 1 }]}>
            {copy.legalBasis}
          </Text>
          <TouchableOpacity
            onPress={handleReadAloud}
            style={[
              styles.speakBtn,
              {
                backgroundColor: isSpeaking ? colors.primary : colors.muted,
                borderColor: isSpeaking ? colors.primary : colors.border,
              },
            ]}
            activeOpacity={0.7}
          >
            <Feather
              name={isSpeaking ? "volume-x" : "volume-2"}
              size={14}
              color={isSpeaking ? "#fff" : colors.mutedForeground}
            />
            <Text
              style={[
                styles.speakBtnText,
                { color: isSpeaking ? "#fff" : colors.mutedForeground },
              ]}
            >
              {isSpeaking ? "Stop" : "Read Aloud"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

function TranscriptBox({
  transcript,
  listening,
  isSupported,
}: {
  transcript: string;
  listening: boolean;
  isSupported: boolean;
}) {
  const colors = useColors();

  if (!isSupported) {
    const message =
      Platform.OS === "web"
        ? "Live speech detection requires Chrome or Safari. Tap phrases below manually."
        : "Live speech detection requires the full device build (not Expo Go). Use the manual phrase buttons below — they work the same way.";
    return (
      <View style={[styles.transcriptBox, { backgroundColor: colors.card, borderColor: colors.warning }]}>
        <Feather name="alert-circle" size={16} color={colors.warning} />
        <Text style={[styles.transcriptUnsupported, { color: colors.mutedForeground }]}>
          {message}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.transcriptBox,
        { backgroundColor: colors.card, borderColor: listening ? colors.success : colors.border },
      ]}
    >
      <View style={styles.transcriptHeader}>
        <WaveformBars listening={listening} />
        <Text style={[styles.transcriptLabel, { color: listening ? colors.success : colors.mutedForeground }]}>
          {listening ? "Listening..." : "Waiting for microphone..."}
        </Text>
      </View>
      <Text
        style={[styles.transcriptText, { color: transcript ? colors.foreground : colors.mutedForeground }]}
        numberOfLines={3}
      >
        {transcript || "Speak near the device — guidance appears automatically when a phrase is detected."}
      </Text>
    </View>
  );
}

function ManualPhraseGrid({
  category,
  onSelect,
}: {
  category: ScenarioCategory;
  onSelect: (s: Scenario) => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.phraseGrid}>
      {category.scenarios.map((s) => (
        <TouchableOpacity
          key={s.id}
          style={[styles.phraseBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => {
            Haptics.selectionAsync();
            onSelect(s);
          }}
          activeOpacity={0.7}
        >
          <Feather
            name={
              s.severity === "important"
                ? "alert-triangle"
                : s.severity === "caution"
                  ? "alert-circle"
                  : "chevron-right"
            }
            size={13}
            color={
              s.severity === "important"
                ? colors.accent
                : s.severity === "caution"
                  ? colors.warning
                  : colors.mutedForeground
            }
          />
          <Text style={[styles.phraseBtnText, { color: colors.foreground }]} numberOfLines={2}>
            {s.policePhrase}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function ActiveStatusStack({
  listening,
  isSupported,
  transcript,
  speechError,
  jurisdiction,
  contactCount,
  phraseCount,
  lastPhrase,
  hasPasscode,
}: {
  listening: boolean;
  isSupported: boolean;
  transcript: string;
  speechError: string;
  jurisdiction: string;
  contactCount: number;
  phraseCount: number;
  lastPhrase?: string;
  hasPasscode: boolean;
}) {
  const colors = useColors();
  const transcriptSaved = transcript.trim().length > 0;
  const micColor = !isSupported ? colors.warning : listening ? colors.success : colors.warning;
  const emergencyReady = contactCount > 0;
  const rows = [
    {
      icon: listening ? "radio" : "mic",
      label: !isSupported ? "Mic fallback" : listening ? "Live mic listening" : "Mic waiting",
      detail: !isSupported
        ? "Use test phrases while this browser/device blocks speech recognition."
        : listening
          ? "Speak near the phone. Rights cards appear when a phrase matches."
          : "Tap Retry Live Mic if speech does not begin.",
      color: micColor,
    },
    {
      icon: transcriptSaved ? "file-text" : "edit-3",
      label: transcriptSaved ? "Transcript saving" : "Transcript empty",
      detail: transcriptSaved ? "Live words are being added to this stop report." : "No transcript captured yet.",
      color: transcriptSaved ? colors.success : colors.mutedForeground,
    },
    {
      icon: "map-pin",
      label: jurisdiction,
      detail: "Jurisdiction syncs to Rights, History, AI analysis, and exported reports.",
      color: colors.primary,
    },
    {
      icon: emergencyReady ? "users" : "user-plus",
      label: emergencyReady ? `${contactCount} emergency contact${contactCount === 1 ? "" : "s"}` : "No emergency contacts",
      detail: emergencyReady
        ? `${hasPasscode ? "Passcode protected" : "Set a passcode in History when you can."}`
        : "Add contacts so Emergency SMS can be prepared quickly.",
      color: emergencyReady ? colors.success : colors.warning,
    },
  ];

  return (
    <View style={[styles.activeStackCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.activeStackHeader}>
        <View style={[styles.activeStackIcon, { backgroundColor: colors.success + "18" }]}>
          <Feather name="activity" size={16} color={colors.success} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.activeStackTitle, { color: colors.foreground }]}>Shield Mode Live</Text>
          <Text style={[styles.activeStackSub, { color: colors.mutedForeground }]}>
            {phraseCount} phrase{phraseCount === 1 ? "" : "s"} logged this session
          </Text>
        </View>
      </View>

      {lastPhrase && (
        <View style={[styles.lastPhraseBox, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}>
          <Feather name="zap" size={14} color={colors.primary} />
          <Text style={[styles.lastPhraseText, { color: colors.foreground }]}>Last detected: “{lastPhrase}”</Text>
        </View>
      )}

      {!!speechError && (
        <View style={[styles.stackWarningBox, { backgroundColor: colors.warning + "12", borderColor: colors.warning + "35" }]}>
          <Feather name="alert-circle" size={14} color={colors.warning} />
          <Text style={[styles.stackWarningText, { color: colors.foreground }]}>{speechError}</Text>
        </View>
      )}

      {rows.map((row) => (
        <View key={row.label} style={[styles.activeStackRow, { borderColor: colors.border }]}>
          <View style={[styles.activeStackRowIcon, { backgroundColor: row.color + "16" }]}>
            <Feather name={row.icon as any} size={14} color={row.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.activeStackRowTitle, { color: colors.foreground }]}>{row.label}</Text>
            <Text style={[styles.activeStackRowText, { color: colors.mutedForeground }]}>{row.detail}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export default function MonitorScreen() {
  const {
    isActive,
    isRecording,
    currentGuidance,
    sessionLog,
    contacts,
    recordingDuration,
    ttsEnabled,
    toggleTTS,
    toggleActive,
    selectGuidance,
    clearGuidance,
    sendEmergencyAlert,
    setLiveTranscript,
    jurisdiction,
    setJurisdiction,
    coachingLanguage,
    setCoachingLanguage,
  } = useApp();
  const { hasPasscode } = usePasscode();

  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedCategory, setSelectedCategory] = useState(scenarioCategories[0].id);
  const [transcript, setTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(true);
  const [speechError, setSpeechError] = useState("");
  const [autoMatch, setAutoMatch] = useState<{ scenario: Scenario; matched: string } | null>(null);
  const jurisdictionOptions = [
    { label: "General U.S.", value: "General U.S." },
    ...allStateCodes,
  ];

  const recognitionRef = useRef<ReturnType<typeof createSpeechRecognition> | null>(null);
  const ttsEnabledRef = useRef(ttsEnabled);
  const finalTranscriptRef = useRef("");

  useEffect(() => {
    ttsEnabledRef.current = ttsEnabled;
  }, [ttsEnabled]);

  const activeCategory =
    scenarioCategories.find((c) => c.id === selectedCategory) ?? scenarioCategories[0];
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const handleAutoMatch = useCallback(
    (scenario: Scenario, matchedText: string) => {
      setAutoMatch({ scenario, matched: matchedText });
      selectGuidance(scenario, ttsEnabledRef.current, matchedText);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    },
    [selectGuidance],
  );

  const startLiveRecognition = useCallback(
    (resetTranscript = false) => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }

      setSpeechError("");
      setIsSpeechSupported(true);

      if (resetTranscript) {
      setTranscript("");
      finalTranscriptRef.current = "";
      setAutoMatch(null);
      }

      const rec = createSpeechRecognition({
        onTranscript: (text, isFinal) => {
          const cleanText = text.trim();
          if (!cleanText) return;

          if (isFinal) {
            const separator = finalTranscriptRef.current ? "\n" : "";
            finalTranscriptRef.current = `${finalTranscriptRef.current}${separator}${cleanText}`;
            setTranscript(finalTranscriptRef.current);
            setLiveTranscript(finalTranscriptRef.current);
            return;
          }

          const preview = finalTranscriptRef.current
            ? `${finalTranscriptRef.current}\n${cleanText}`
            : cleanText;
          setTranscript(preview);
          setLiveTranscript(preview);
        },
        onMatch: (scenario, matched) => handleAutoMatch(scenario, matched),
        onError: (err) => {
          console.warn("Speech recognition error:", err);
          setSpeechError(err);
          if (
            err.includes("full app build") ||
            err.includes("not supported") ||
            err.includes("permission") ||
            err.includes("not-allowed")
          ) {
            setIsSpeechSupported(false);
          }
        },
        onStateChange: (listening) => setIsListening(listening),
      });

      setIsSpeechSupported(rec.isSupported);
      recognitionRef.current = rec;
      rec.start();

      if (ttsEnabledRef.current) {
        speakText(
          coachingLanguage === "es"
            ? "Citizen Shield está activo y escuchando. Mostraré información de derechos automáticamente."
            : "Citizen Shield is now active and listening. I will show rights information automatically.",
          { language: coachingLanguage === "es" ? "es-US" : "en-US" },
        );
      }
    },
    [coachingLanguage, handleAutoMatch, setLiveTranscript],
  );

  useEffect(() => {
    if (!isActive) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      setTranscript("");
      finalTranscriptRef.current = "";
      setIsListening(false);
      setSpeechError("");
      setAutoMatch(null);
    }
  }, [isActive]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    };
  }, []);

  const handleManualSelect = useCallback(
    (scenario: Scenario) => {
      setAutoMatch(null);
      selectGuidance(scenario, ttsEnabledRef.current);
    },
    [selectGuidance],
  );

  const handleActivatePress = useCallback(async () => {
    if (isActive) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      await toggleActive();
      return;
    }

    startLiveRecognition(true);
    await toggleActive();
  }, [isActive, startLiveRecognition, toggleActive]);

  const handlePulledOverMode = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    if (!isActive) {
      startLiveRecognition(true);
      await toggleActive();
    }
    speakText(
      coachingLanguage === "es"
        ? "Modo Shield activo. Mantén la calma. Mantén las manos visibles. No resistas físicamente. Puedes preguntar si estás detenido y decir que no das consentimiento para registros."
        : "Shield mode active. Stay calm. Keep your hands visible. Do not physically resist. You can ask if you are being detained and you can say you do not consent to searches.",
      { language: coachingLanguage === "es" ? "es-US" : "en-US" },
    );
  }, [coachingLanguage, isActive, startLiveRecognition, toggleActive]);

  const handleVoiceResponseTest = useCallback(() => {
    const testPhrase = "Can I search your car?";
    const match = matchTranscript(testPhrase);
    setSpeechError("");
    finalTranscriptRef.current = testPhrase;
    setTranscript(testPhrase);
    setLiveTranscript(testPhrase);

    if (match) {
      handleAutoMatch(match.scenario, match.matched);
      return;
    }

    setSpeechError("Test phrase did not match a rights scenario.");
  }, [handleAutoMatch, setLiveTranscript]);

  const handleCloseGuidance = useCallback(() => {
    setAutoMatch(null);
    clearGuidance();
  }, [clearGuidance]);

  const handleEmergencyPress = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      "Prepare Emergency SMS?",
      contacts.length > 0
        ? `This will open a message to ${contacts.length} saved contact${contacts.length === 1 ? "" : "s"} with your location if available. Send it only when you want those contacts notified.`
        : "No emergency contacts are saved yet. Add contacts from the Contacts tab before relying on this.",
      contacts.length > 0
        ? [
            { text: "Cancel", style: "cancel" },
            { text: "Prepare SMS", style: "destructive", onPress: () => sendEmergencyAlert() },
          ]
        : [
            { text: "Cancel", style: "cancel" },
            { text: "Open Contacts", onPress: () => router.push("/contacts") },
          ],
    );
  }, [contacts.length, router, sendEmergencyAlert]);

  return (
    <PremiumScreen>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <View style={styles.headerCenter}>
          <Text
            style={[styles.headerTitle, { color: colors.foreground }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
            Citizen Shield
          </Text>
          <Text
            style={[styles.headerSub, { color: colors.mutedForeground }]}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.9}
          >
            Real-time rights info{"\n"}and incident reports
          </Text>
        </View>
        <View style={styles.headerRight}>
          {isRecording && (
            <View style={styles.recBadge}>
              <RecordingDot />
              <Text style={[styles.recTime, { color: colors.accent }]}>
                {formatDuration(recordingDuration)}
              </Text>
            </View>
          )}
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              toggleTTS();
            }}
            style={[
              styles.ttsToggle,
              {
                backgroundColor: ttsEnabled ? colors.primary + "22" : colors.muted,
                borderColor: ttsEnabled ? colors.primary : colors.border,
              },
            ]}
            activeOpacity={0.7}
          >
            <Feather
              name={ttsEnabled ? "volume-2" : "volume-x"}
              size={16}
              color={ttsEnabled ? colors.primary : colors.mutedForeground}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 120 + bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <CommandCenterHero
          isActive={isActive}
          phraseCount={sessionLog.length}
          contactCount={contacts.length}
          jurisdiction={jurisdiction}
        />

        {/* Shield mode */}
        {!isActive && (
          <TouchableOpacity
            onPress={handlePulledOverMode}
            style={[styles.shieldModeCard, { borderColor: colors.accent + "55" }]}
            activeOpacity={0.86}
          >
            <LinearGradient
              colors={["rgba(239,68,68,0.24)", "rgba(8,8,8,0.94)", "rgba(127,29,29,0.24)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.shieldModeGradient}
            >
              <Image source={require("@/assets/images/icon.png")} style={styles.shieldModeIcon} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.shieldModeTitle, { color: colors.foreground }]}>I’m Being Pulled Over</Text>
                <Text style={[styles.shieldModeText, { color: colors.mutedForeground }]}>Instantly start listening, show calm safety reminders, and save a stop report.</Text>
              </View>
              <Feather name="chevron-right" size={20} color={colors.accent} />
            </LinearGradient>
          </TouchableOpacity>
        )}

        <StopFlowCard />

        <CoachingLanguageCard
          coachingLanguage={coachingLanguage}
          onChange={setCoachingLanguage}
        />

        <View style={[styles.jurisdictionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionMiniLabel, { color: colors.mutedForeground }]}>JURISDICTION</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {jurisdictionOptions.map((option) => (
              <TouchableOpacity
                key={option.value}
                onPress={() => setJurisdiction(option.label)}
                style={[styles.jurisdictionChip, {
                  backgroundColor: jurisdiction === option.label ? colors.primary : colors.muted,
                  borderColor: jurisdiction === option.label ? colors.primary : colors.border,
                }]}
              >
                <Text style={[styles.jurisdictionChipText, { color: jurisdiction === option.label ? "#fff" : colors.foreground }]}>{option.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={[styles.jurisdictionNote, { color: colors.mutedForeground }]}>
            This selection syncs with the Rights tab and saved reports. It is legal information, not legal advice.
          </Text>
        </View>

        {/* Activate button */}
        <View style={styles.activateSection}>
          <ActivateButton isActive={isActive} onPress={handleActivatePress} />
          {!isActive && (
            <Text style={[styles.inactiveHint, { color: colors.mutedForeground }]}>
              Start a stop session. The app listens in real time, shows safe phrases, and saves a report for analysis.
            </Text>
          )}
          {isActive && (
            <View style={[styles.statusBadge, { backgroundColor: colors.success + "22" }]}>
              <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.statusText, { color: colors.success }]}>
                Active · Listening · {ttsEnabled ? "Voice On" : "Voice Off"}
              </Text>
            </View>
          )}
        </View>

        {/* Active state */}
        {isActive && (
          <>
            <ActiveStatusStack
              listening={isListening}
              isSupported={isSpeechSupported}
              transcript={transcript}
              speechError={speechError}
              jurisdiction={jurisdiction}
              contactCount={contacts.length}
              phraseCount={sessionLog.length}
              lastPhrase={autoMatch?.matched ?? sessionLog[0]?.phrase}
              hasPasscode={hasPasscode}
            />

            <TranscriptBox
              transcript={transcript}
              listening={isListening}
              isSupported={isSpeechSupported}
            />

            <View style={[styles.voiceTestCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.voiceTestHeader}>
                <View style={[styles.voiceTestIcon, { backgroundColor: isListening ? colors.success + "22" : colors.primary + "18" }]}>
                  <Feather name={isListening ? "radio" : "mic"} size={16} color={isListening ? colors.success : colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.voiceTestTitle, { color: colors.foreground }]}>Live Voice Test</Text>
                  <Text style={[styles.voiceTestText, { color: colors.mutedForeground }]}>
                    Say: “Can I search your car?” A rights response should appear automatically.
                  </Text>
                </View>
              </View>

              {!!speechError && (
                <View style={[styles.voiceError, { backgroundColor: colors.warning + "12", borderColor: colors.warning + "44" }]}>
                  <Feather name="alert-circle" size={14} color={colors.warning} />
                  <Text style={[styles.voiceErrorText, { color: colors.mutedForeground }]}>{speechError}</Text>
                </View>
              )}

              <View style={styles.voiceTestActions}>
                <TouchableOpacity
                  onPress={() => startLiveRecognition(false)}
                  style={[styles.voiceTestBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
                  activeOpacity={0.82}
                >
                  <Feather name="mic" size={14} color="#fff" />
                  <Text style={[styles.voiceTestBtnText, { color: "#fff" }]}>Retry Live Mic</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleVoiceResponseTest}
                  style={[styles.voiceTestBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                  activeOpacity={0.82}
                >
                  <Feather name="play-circle" size={14} color={colors.primary} />
                  <Text style={[styles.voiceTestBtnText, { color: colors.primary }]}>Run Response Test</Text>
                </TouchableOpacity>
              </View>
            </View>

            {currentGuidance && (
              <View style={styles.guidanceSection}>
                <GuidanceCard
                  scenario={currentGuidance}
                  matchedText={autoMatch?.matched ?? currentGuidance.policePhrase}
                  isAutoDetected={autoMatch !== null}
                  ttsEnabled={ttsEnabled}
                  jurisdiction={jurisdiction}
                  coachingLanguage={coachingLanguage}
                  onClose={handleCloseGuidance}
                />
              </View>
            )}

            <View style={[styles.safetyCard, { backgroundColor: colors.warning + "12", borderColor: colors.warning + "44" }]}>
              <Text style={[styles.safetyTitle, { color: colors.foreground }]}>Stay safe first</Text>
              <Text style={[styles.safetyText, { color: colors.mutedForeground }]}>Do not physically resist. Follow lawful orders. Say “I do not consent to searches” calmly. Ask “Am I being detained or am I free to go?” when appropriate.</Text>
            </View>

            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
              TEST MODE — TAP WHAT WAS SAID
            </Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
              {scenarioCategories.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setSelectedCategory(cat.id)}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor:
                        selectedCategory === cat.id ? colors.primary : colors.card,
                      borderColor:
                        selectedCategory === cat.id ? colors.primary : colors.border,
                    },
                  ]}
                  activeOpacity={0.7}
                >
                  <Feather
                    name={cat.icon as any}
                    size={13}
                    color={
                      selectedCategory === cat.id ? "#fff" : colors.mutedForeground
                    }
                  />
                  <Text
                    style={[
                      styles.catChipText,
                      {
                        color:
                          selectedCategory === cat.id ? "#fff" : colors.foreground,
                      },
                    ]}
                  >
                    {cat.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <ManualPhraseGrid category={activeCategory} onSelect={handleManualSelect} />
          </>
        )}

        {/* Inactive state — how it works */}
        {!isActive && (
          <View
            style={[styles.featuresBox, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Text style={[styles.featuresTitle, { color: colors.foreground }]}>How it works</Text>
            {[
              { icon: "shield", text: "Tap I’m Being Pulled Over for instant Shield Mode" },
              { icon: "mic", text: "Start Stop listens in real time and saves a report" },
              { icon: "globe", text: "Switch coaching and voice readout between English and Spanish" },
              { icon: "briefcase", text: "History can analyze if you should contact a lawyer" },
              { icon: "file-text", text: "Export a clean stop report for yourself or an attorney" },
            ].map((f, i) => (
              <View key={i} style={styles.featureRow}>
                <View style={[styles.featureIcon, { backgroundColor: colors.primary + "22" }]}>
                  <Feather name={f.icon as any} size={16} color={colors.primary} />
                </View>
                <Text style={[styles.featureText, { color: colors.foreground }]}>{f.text}</Text>
              </View>
            ))}

            <View style={[styles.ttsNote, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Feather name={ttsEnabled ? "volume-2" : "volume-x"} size={14} color={ttsEnabled ? colors.primary : colors.mutedForeground} />
              <Text style={[styles.ttsNoteText, { color: colors.mutedForeground }]}>
                Voice readout is currently{" "}
                <Text style={{ color: ttsEnabled ? colors.primary : colors.accent, fontFamily: "Inter_600SemiBold" }}>
                  {ttsEnabled ? "ON" : "OFF"}
                </Text>
                . Toggle with the speaker icon above.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Emergency SOS bar */}
      <View
        style={[
          styles.sosBar,
          { backgroundColor: colors.background, paddingBottom: bottomPad + insets.bottom + 8 },
        ]}
      >
        <TouchableOpacity
          style={[styles.sosBtn, { backgroundColor: colors.accent }]}
          onPress={handleEmergencyPress}
          activeOpacity={0.85}
        >
          <Feather name="alert-octagon" size={20} color="#fff" />
          <Text style={styles.sosBtnText}>EMERGENCY ALERT</Text>
        </TouchableOpacity>
      </View>
    </PremiumScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  commandHero: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 18,
    marginBottom: 12,
    overflow: "hidden",
  },
  commandHeroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  commandLogo: {
    width: 52,
    height: 52,
    borderRadius: 16,
  },
  commandStatus: {
    minHeight: 34,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  commandStatusDot: { width: 7, height: 7, borderRadius: 4 },
  commandStatusText: { fontSize: 12, fontFamily: "Inter_800ExtraBold", textTransform: "uppercase", letterSpacing: 0.6 },
  commandEyebrow: {
    fontSize: 11,
    fontFamily: "Inter_800ExtraBold",
    letterSpacing: 1,
    marginBottom: 7,
  },
  commandTitle: {
    fontSize: 26,
    fontFamily: "Inter_800ExtraBold",
    lineHeight: 32,
    marginBottom: 8,
  },
  commandText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
    marginBottom: 16,
  },
  commandMetricRow: { flexDirection: "row", gap: 8 },
  commandMetric: {
    width: 74,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  commandMetricWide: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  commandMetricValue: { fontSize: 15, fontFamily: "Inter_800ExtraBold" },
  commandMetricLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", marginTop: 2 },
  shieldModeCard: {
    borderWidth: 1,
    borderRadius: 19,
    marginBottom: 12,
    overflow: "hidden",
  },
  shieldModeGradient: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 15,
  },
  shieldModeIcon: { width: 48, height: 48, borderRadius: 15 },
  shieldModeTitle: { fontSize: 20, fontFamily: "Inter_800ExtraBold" },
  shieldModeText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21, marginTop: 4 },
  flowCard: { borderRadius: 18, borderWidth: 1, padding: 15, marginBottom: 12 },
  flowHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  flowTitle: { fontSize: 16, fontFamily: "Inter_800ExtraBold" },
  flowTag: {
    overflow: "hidden",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 10,
    fontFamily: "Inter_800ExtraBold",
    letterSpacing: 0.8,
  },
  flowStepRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  flowStep: { alignItems: "center", gap: 5, width: 58 },
  flowStepIcon: { width: 34, height: 34, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  flowStepText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  flowLine: { flex: 1, height: 1, opacity: 0.8, marginHorizontal: -2, marginBottom: 18 },
  flowText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  languageCard: { borderRadius: 14, borderWidth: 1, padding: 13, marginBottom: 12, gap: 10 },
  languageHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  languageTitle: { fontSize: 16, fontFamily: "Inter_800ExtraBold", marginTop: 3 },
  languageChipRow: { flexDirection: "row", gap: 8 },
  languageChip: {
    flex: 1,
    minHeight: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  languageChipText: { fontSize: 14, fontFamily: "Inter_800ExtraBold" },
  languageNote: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  jurisdictionCard: { borderRadius: 14, borderWidth: 1, padding: 13, marginBottom: 18, gap: 8 },
  sectionMiniLabel: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 1 },
  jurisdictionChip: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8, minHeight: 38 },
  jurisdictionChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  jurisdictionNote: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  safetyCard: { borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 16 },
  safetyTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 5 },
  safetyText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-end",
  },
  headerCenter: { flex: 1, alignItems: "center", paddingHorizontal: 64 },
  headerTitle: { fontSize: 32, fontFamily: "Inter_800ExtraBold", textAlign: "center", letterSpacing: 0 },
  headerSub: { fontSize: 14, fontFamily: "Inter_500Medium", marginTop: 4, textAlign: "center", letterSpacing: 0, lineHeight: 19 },
  headerRight: { position: "absolute", right: 20, bottom: 16, flexDirection: "row", alignItems: "center", gap: 10 },
  recBadge: { flexDirection: "row", alignItems: "center", gap: 6 },
  recDot: { width: 10, height: 10, borderRadius: 5 },
  recTime: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  ttsToggle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20 },
  activateSection: { alignItems: "center", marginBottom: 24 },
  activateRing: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  activateBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  activateIconShell: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    marginBottom: 2,
  },
  activateBtnText: {
    fontSize: 19,
    fontFamily: "Inter_800ExtraBold",
    color: "#fff",
    letterSpacing: 0,
  },
  activateBtnSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.75)",
    textAlign: "center",
    paddingHorizontal: 28,
    lineHeight: 18,
  },
  inactiveHint: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 12,
    paddingHorizontal: 32,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 12,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  activeStackCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    marginBottom: 16,
  },
  activeStackHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  activeStackIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  activeStackTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  activeStackSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  lastPhraseBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  lastPhraseText: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", lineHeight: 20 },
  stackWarningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  stackWarningText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 19 },
  activeStackRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  activeStackRowIcon: { width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  activeStackRowTitle: { fontSize: 15, fontFamily: "Inter_700Bold", marginBottom: 2 },
  activeStackRowText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  transcriptBox: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    marginBottom: 16,
    gap: 8,
  },
  transcriptHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  transcriptLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 },
  transcriptText: { fontSize: 16, fontFamily: "Inter_400Regular", lineHeight: 23, minHeight: 48 },
  transcriptUnsupported: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 20 },
  voiceTestCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    marginBottom: 16,
  },
  voiceTestHeader: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  voiceTestIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  voiceTestTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 3 },
  voiceTestText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  voiceError: { flexDirection: "row", alignItems: "flex-start", gap: 8, borderRadius: 10, borderWidth: 1, padding: 10 },
  voiceErrorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 19 },
  voiceTestActions: { flexDirection: "row", gap: 10 },
  voiceTestBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 8,
  },
  voiceTestBtnText: { fontSize: 13, fontFamily: "Inter_700Bold", textAlign: "center", flexShrink: 1 },
  waveform: { flexDirection: "row", alignItems: "flex-end", gap: 3, height: 24 },
  waveBar: { width: 4, borderRadius: 2, minHeight: 4 },
  guidanceSection: { marginBottom: 20 },
  guidanceCard: { borderRadius: 12, padding: 16, borderLeftWidth: 4 },
  guidanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  guidanceHeaderLeft: { flex: 1, gap: 4 },
  autoBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  autoDot: { width: 7, height: 7, borderRadius: 4 },
  autoText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  detectedPhrase: { fontSize: 12, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  guidanceTitle: { fontSize: 19, fontFamily: "Inter_700Bold", marginBottom: 8 },
  guidanceText: { fontSize: 16, fontFamily: "Inter_400Regular", lineHeight: 24 },
  canSayBox: { borderRadius: 8, padding: 12, marginTop: 12 },
  canSayLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 6 },
  canSayItem: { fontSize: 15, fontFamily: "Inter_400Regular", fontStyle: "italic", marginBottom: 4, lineHeight: 21 },
  liveJurisdictionBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    borderRadius: 10,
    borderWidth: 1,
    padding: 11,
    marginTop: 12,
  },
  liveJurisdictionLabel: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.8, marginBottom: 4 },
  liveJurisdictionText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  guidanceFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
  },
  legalBasis: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  speakBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  speakBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  catScroll: { marginBottom: 14 },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  catChipText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  phraseGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  phraseBtn: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    width: "47%",
  },
  phraseBtnText: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1, lineHeight: 18 },
  featuresBox: { borderRadius: 14, padding: 18, borderWidth: 1, marginTop: 8 },
  featuresTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", marginBottom: 14 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: { fontSize: 15, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 21 },
  ttsNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  ttsNoteText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 20 },
  sosBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  sosBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 15,
    borderRadius: 14,
    shadowColor: "#EF4444",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  sosBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: 1 },
});
