import { Feather } from "@expo/vector-icons";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  fanZonePassFeatures,
  fanZoneEvents,
  getRecommendedStreet,
  getRecommendedZone,
  parkingZones,
  ratingSignals,
  worldCupTips,
} from "@/data/safeParkData";
import { useColors } from "@/hooks/useColors";

const apiIdeas = [
  {
    title: "Incident density",
    source: "LA Open Data / Socrata",
    note: "Vehicle break-ins, theft, assault, vandalism, and calls-for-service near a block.",
  },
  {
    title: "Lighting confidence",
    source: "LA Bureau of Street Lighting + 311",
    note: "Streetlight assets and outage reports, weighted higher after sunset.",
  },
  {
    title: "Parking restriction risk",
    source: "LADOT / curb rules",
    note: "Meters, tow-away windows, permit blocks, and street sweeping reminders.",
  },
  {
    title: "Apartment block context",
    source: "Parcel, zoning, building footprints",
    note: "Apartment density, entryways, windows facing the street, and resident sightlines.",
  },
  {
    title: "Camera likelihood",
    source: "Business frontage + user reports",
    note: "Private cameras are more realistic than public CCTV coverage for Venice.",
  },
  {
    title: "Human presence",
    source: "Places, events, transit, and venue hours",
    note: "Open businesses and event crowds can improve visibility but also raise theft opportunity.",
  },
];

export default function SavedScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const best = getRecommendedZone();
  const bestStreet = getRecommendedStreet();

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 110 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.eyebrow, { color: colors.primary }]}>SAFE PARK PLAN</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>Venice fan-zone parking</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          The product should answer one question fast near the Venice fan-zone footprint: can I leave my car here and feel normal walking away?
        </Text>
      </View>

      <View style={[styles.recommendCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.recommendHeader}>
          <View style={[styles.iconBubble, { backgroundColor: "#22C55E22" }]}>
            <Feather name="thumbs-up" size={19} color="#22C55E" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.recommendLabel, { color: colors.mutedForeground }]}>CURRENT BEST STARTING POINT</Text>
            <Text style={[styles.recommendTitle, { color: colors.foreground }]}>{best.name}</Text>
          </View>
          <Text style={styles.recommendScore}>{best.score}</Text>
        </View>
        <Text style={[styles.recommendText, { color: colors.foreground }]}>{best.summary}</Text>
      </View>

      <View style={[styles.recommendCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.recommendHeader}>
          <View style={[styles.iconBubble, { backgroundColor: "#2563EB22" }]}>
            <Feather name="map-pin" size={19} color="#60A5FA" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.recommendLabel, { color: colors.mutedForeground }]}>BEST SAMPLE CURB</Text>
            <Text style={[styles.recommendTitle, { color: colors.foreground }]}>{bestStreet.street}</Text>
            <Text style={[styles.bestStreetCross, { color: colors.mutedForeground }]}>{bestStreet.crossStreets}</Text>
          </View>
          <Text style={styles.recommendScore}>{bestStreet.score}</Text>
        </View>
        <Text style={[styles.recommendText, { color: colors.foreground }]}>{bestStreet.goNoGo}</Text>
      </View>

      <View style={[styles.passCard, { borderColor: "#FACC1566" }]}>
        <View style={styles.passTop}>
          <View>
            <Text style={styles.passEyebrow}>3-DAY FREE TRIAL</Text>
            <Text style={styles.passTitle}>Safe Park Plus</Text>
          </View>
          <Text style={styles.passPrice}>$1/mo</Text>
        </View>
        <Text style={styles.passCopy}>
          Start free for the first Venice fan-zone weekend. Then keep destination curb ratings, sign help, timers, sharing, and alerts for one dollar a month.
        </Text>
        {fanZonePassFeatures.map((feature) => (
          <View key={feature} style={styles.passFeature}>
            <Feather name="check-circle" size={15} color="#FACC15" />
            <Text style={styles.passFeatureText}>{feature}</Text>
          </View>
        ))}
        <View style={styles.trialStrip}>
          <Text style={styles.trialText}>Free for 3 days · Cancel anytime · Built for street parking safety</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>AI score recipe</Text>
        <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
          The model should show why it rated a curb safe or not, not just throw out a number.
        </Text>
      </View>

      {ratingSignals.map((signal) => (
        <View key={signal.id} style={[styles.apiCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.apiHeader}>
            <Text style={[styles.signalWeight, { color: colors.primary }]}>{signal.weight}%</Text>
            <Text style={[styles.apiTitle, { color: colors.foreground }]}>{signal.label}</Text>
          </View>
          <Text style={[styles.apiSource, { color: colors.primary }]}>{signal.source}</Text>
          <Text style={[styles.apiNote, { color: colors.mutedForeground }]}>{signal.detail}</Text>
        </View>
      ))}

      <View style={[styles.rulesCard, { backgroundColor: "#052E16", borderColor: "#22C55E55" }]}>
        <Text style={styles.rulesTitle}>Break-in prevention defaults</Text>
        {[
          "No bags, hoodies, chargers, cups, boxes, or visible clutter.",
          "Choose storefront sightlines or apartment windows over a quiet empty shortcut.",
          "Park under a working streetlight or move the car.",
          "On apartment streets, favor corners, building entrances, and visible doorbell cameras.",
          "For streets like Alberta, treat open parking as useful only if the exact curb passes lighting, signs, and sightline checks.",
          "If you need to hide something, do it before arriving, not after parking.",
          "Drop a pin and set a return timer before walking away.",
        ].map((rule) => (
          <View key={rule} style={styles.ruleRow}>
            <Feather name="shield" size={15} color="#86EFAC" />
            <Text style={styles.ruleText}>{rule}</Text>
          </View>
        ))}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Data pulls to wire next</Text>
        <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
          These become the real scoring engine behind the map layer.
        </Text>
      </View>

      {apiIdeas.map((idea) => (
        <View key={idea.title} style={[styles.apiCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.apiHeader}>
            <Feather name="database" size={16} color={colors.primary} />
            <Text style={[styles.apiTitle, { color: colors.foreground }]}>{idea.title}</Text>
          </View>
          <Text style={[styles.apiSource, { color: colors.primary }]}>{idea.source}</Text>
          <Text style={[styles.apiNote, { color: colors.mutedForeground }]}>{idea.note}</Text>
        </View>
      ))}

      <View style={[styles.worldCupCard, { backgroundColor: "#064E3B", borderColor: "#FACC1566" }]}>
        <Text style={styles.worldCupTitle}>Venice World Cup week copy</Text>
        {fanZoneEvents.map((event) => (
          <View key={event.date} style={styles.eventSummary}>
            <Text style={styles.eventSummaryDate}>{event.date}</Text>
            <Text style={styles.eventSummaryText}>{event.matches.join(" · ")}</Text>
          </View>
        ))}
        {worldCupTips.map((tip) => (
          <View key={tip} style={styles.ruleRow}>
            <Feather name="check" size={15} color="#93C5FD" />
            <Text style={styles.worldCupText}>{tip}</Text>
          </View>
        ))}
      </View>

      <View style={styles.zoneSnapshot}>
        {parkingZones.map((zone) => (
          <View key={zone.id} style={[styles.zoneMini, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.zoneMiniName, { color: colors.foreground }]}>{zone.name}</Text>
            <Text style={[styles.zoneMiniScore, { color: colors.primary }]}>{zone.score}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 18, gap: 14 },
  header: { gap: 7 },
  eyebrow: { fontFamily: "Inter_800ExtraBold", fontSize: 12, letterSpacing: 0 },
  title: { fontFamily: "Inter_800ExtraBold", fontSize: 31, letterSpacing: 0 },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22 },
  recommendCard: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 12 },
  recommendHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBubble: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  recommendLabel: { fontFamily: "Inter_800ExtraBold", fontSize: 10, letterSpacing: 0 },
  recommendTitle: { fontFamily: "Inter_800ExtraBold", fontSize: 22, letterSpacing: 0 },
  bestStreetCross: { fontFamily: "Inter_500Medium", fontSize: 13, lineHeight: 18, marginTop: 2 },
  recommendScore: { color: "#22C55E", fontFamily: "Inter_800ExtraBold", fontSize: 27 },
  recommendText: { fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 21 },
  passCard: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 10, backgroundColor: "#064E3B" },
  passTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  passEyebrow: { color: "#FACC15", fontFamily: "Inter_800ExtraBold", fontSize: 11, letterSpacing: 0 },
  passTitle: { color: "#ECFDF5", fontFamily: "Inter_800ExtraBold", fontSize: 23, letterSpacing: 0, marginTop: 3 },
  passPrice: { color: "#FACC15", fontFamily: "Inter_800ExtraBold", fontSize: 30 },
  passCopy: { color: "#D1FAE5", fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 20 },
  passFeature: { flexDirection: "row", alignItems: "flex-start", gap: 9 },
  passFeatureText: { flex: 1, color: "#ECFDF5", fontFamily: "Inter_600SemiBold", fontSize: 14, lineHeight: 20 },
  trialStrip: { marginTop: 2, minHeight: 42, borderRadius: 12, backgroundColor: "#FACC151A", borderWidth: 1, borderColor: "#FACC154D", alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  trialText: { color: "#FEF9C3", fontFamily: "Inter_800ExtraBold", fontSize: 12, textAlign: "center", lineHeight: 17 },
  rulesCard: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 10 },
  rulesTitle: { color: "#DCFCE7", fontFamily: "Inter_800ExtraBold", fontSize: 18 },
  ruleRow: { flexDirection: "row", alignItems: "flex-start", gap: 9 },
  ruleText: { flex: 1, color: "#BBF7D0", fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 20 },
  sectionHeader: { gap: 5, marginTop: 4 },
  sectionTitle: { fontFamily: "Inter_800ExtraBold", fontSize: 20 },
  sectionSub: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  apiCard: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 7 },
  apiHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  signalWeight: { fontFamily: "Inter_800ExtraBold", fontSize: 16, minWidth: 40 },
  apiTitle: { fontFamily: "Inter_800ExtraBold", fontSize: 16 },
  apiSource: { fontFamily: "Inter_700Bold", fontSize: 13 },
  apiNote: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  worldCupCard: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 10 },
  worldCupTitle: { color: "#DBEAFE", fontFamily: "Inter_800ExtraBold", fontSize: 18 },
  eventSummary: { borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", padding: 10, gap: 4 },
  eventSummaryDate: { color: "#FACC15", fontFamily: "Inter_800ExtraBold", fontSize: 13 },
  eventSummaryText: { color: "#ECFDF5", fontFamily: "Inter_600SemiBold", fontSize: 13, lineHeight: 18 },
  worldCupText: { flex: 1, color: "#BFDBFE", fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 20 },
  zoneSnapshot: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  zoneMini: { borderWidth: 1, borderRadius: 12, padding: 12, width: "48%", gap: 7 },
  zoneMiniName: { fontFamily: "Inter_700Bold", fontSize: 13 },
  zoneMiniScore: { fontFamily: "Inter_800ExtraBold", fontSize: 22 },
});
