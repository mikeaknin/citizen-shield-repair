import { Feather } from "@expo/vector-icons";
import React from "react";
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { parkingZones, safetyLevelCopy } from "@/data/safeParkData";
import { useColors } from "@/hooks/useColors";

function levelColor(level: string) {
  if (level === "low") return "#22C55E";
  if (level === "watch") return "#F59E0B";
  return "#EF4444";
}

export default function AreasScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const openAreaDirections = async (zone: (typeof parkingZones)[number]) => {
    try {
      const destination = `${zone.latitude},${zone.longitude}`;
      const label = encodeURIComponent(`${zone.name}, ${zone.area}`);
      const url =
        Platform.OS === "ios"
          ? `http://maps.apple.com/?daddr=${destination}&q=${label}`
          : `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open maps", "Try again, or choose the area manually.");
    }
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 110 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.eyebrow, { color: "#FACC15" }]}>SAFE PARK INTELLIGENCE</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>Venice parking safety</Text>
          </View>
          <View style={styles.shieldMark}>
            <Feather name="shield" size={22} color="#86EFAC" />
          </View>
        </View>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Fan-zone parking pressure, apartment-side-street overflow, and beach-adjacent curb risk in one clean safety view.
        </Text>
      </View>

      <View style={[styles.trustHero, { borderColor: "#22C55E55" }]}>
        <View style={styles.trustHeroTop}>
          <View>
            <Text style={styles.trustEyebrow}>LIVE PILOT COVERAGE</Text>
          <Text style={styles.trustTitle}>Pilot clusters today. Every public curb segment is the goal.</Text>
          </View>
          <Text style={styles.trustScore}>AI</Text>
        </View>
        <View style={styles.statRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{parkingZones.length}</Text>
            <Text style={styles.statLabel}>pilot clusters</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>6</Text>
            <Text style={styles.statLabel}>signals</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>All</Text>
            <Text style={styles.statLabel}>public curbs next</Text>
          </View>
        </View>
      </View>

      <View style={[styles.coverageNote, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Feather name="info" size={16} color={colors.primary} />
        <Text style={[styles.coverageText, { color: colors.mutedForeground }]}>
          This prototype shows representative Venice clusters. The finished app should rate every public street-parking segment near the destination, including apartment blocks, side streets, and beach overflow.
        </Text>
      </View>

      {parkingZones
        .slice()
        .sort((a, b) => b.score - a.score)
        .map((zone, index) => {
          const accent = levelColor(zone.level);
          return (
            <View key={zone.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.cardHeader}>
                <View style={[styles.rank, { backgroundColor: accent + "18", borderColor: accent + "55" }]}>
                  <Text style={[styles.rankText, { color: accent }]}>{index + 1}</Text>
                </View>
                <View style={styles.headerCopy}>
                  <Text style={[styles.zoneName, { color: colors.foreground }]}>{zone.name}</Text>
                  <Text style={[styles.zoneArea, { color: colors.mutedForeground }]}>{zone.area}</Text>
                  <Text style={[styles.streetType, { color: colors.mutedForeground }]}>
                    {zone.streetType === "apartment" ? "Apartment street parking" : `${zone.streetType} parking`}
                  </Text>
                </View>
                <View style={[styles.scoreBox, { backgroundColor: accent + "16", borderColor: accent + "55" }]}>
                  <Text style={[styles.score, { color: accent }]}>{zone.score}</Text>
                  <Text style={[styles.scoreCaption, { color: accent }]}>SAFE</Text>
                </View>
              </View>

              <View style={styles.cardMetaRow}>
                <View style={[styles.statusPill, { backgroundColor: accent + "14", borderColor: accent + "44" }]}>
                  <Feather name={zone.level === "elevated" ? "alert-triangle" : "shield"} size={14} color={accent} />
                  <Text style={[styles.statusText, { color: accent }]}>
                    {safetyLevelCopy[zone.level].label}
                  </Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                  <Feather name="eye" size={14} color={colors.mutedForeground} />
                  <Text style={[styles.statusText, { color: colors.mutedForeground }]}>
                    {safetyLevelCopy[zone.level].tone}
                  </Text>
                </View>
              </View>

              <Text style={[styles.summary, { color: colors.foreground }]}>{zone.summary}</Text>
              <Text style={[styles.bestForLabel, { color: colors.mutedForeground }]}>BEST FOR</Text>
              <Text style={[styles.bestFor, { color: colors.foreground }]}>{zone.bestFor}</Text>

              <View style={styles.cautionList}>
                {zone.cautions.map((caution) => (
                  <View key={caution} style={styles.cautionRow}>
                    <Feather name="minus-circle" size={14} color={colors.mutedForeground} />
                    <Text style={[styles.cautionText, { color: colors.mutedForeground }]}>{caution}</Text>
                  </View>
                ))}
              </View>

              <Pressable onPress={() => openAreaDirections(zone)} style={styles.takeMeButton}>
                <Feather name="navigation" size={16} color="#fff" />
                <Text style={styles.takeMeText}>Take me there</Text>
              </Pressable>
            </View>
          );
        })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 18, gap: 14 },
  header: { gap: 9, marginBottom: 2 },
  headerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14 },
  shieldMark: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "#052E16", borderWidth: 1, borderColor: "#22C55E55" },
  eyebrow: { fontFamily: "Inter_800ExtraBold", fontSize: 12, letterSpacing: 0 },
  title: { fontFamily: "Inter_800ExtraBold", fontSize: 31, letterSpacing: 0 },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22 },
  trustHero: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 15, backgroundColor: "#064E3B" },
  trustHeroTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 16 },
  trustEyebrow: { color: "#FACC15", fontFamily: "Inter_800ExtraBold", fontSize: 11, letterSpacing: 0 },
  trustTitle: { color: "#ECFDF5", fontFamily: "Inter_800ExtraBold", fontSize: 20, lineHeight: 25, marginTop: 4, maxWidth: 255 },
  trustScore: { color: "#FACC15", fontFamily: "Inter_800ExtraBold", fontSize: 30 },
  statRow: { flexDirection: "row", gap: 8 },
  stat: { flex: 1, minHeight: 62, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  statValue: { color: "#ECFDF5", fontFamily: "Inter_800ExtraBold", fontSize: 19 },
  statLabel: { color: "#BBF7D0", fontFamily: "Inter_700Bold", fontSize: 10, marginTop: 2, textTransform: "uppercase", textAlign: "center" },
  coverageNote: { borderWidth: 1, borderRadius: 14, padding: 13, flexDirection: "row", gap: 10, alignItems: "flex-start" },
  coverageText: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 13, lineHeight: 19 },
  card: { borderWidth: 1, borderRadius: 18, padding: 15, gap: 13 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  rank: { width: 36, height: 36, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  rankText: { fontFamily: "Inter_800ExtraBold", fontSize: 15 },
  headerCopy: { flex: 1 },
  zoneName: { fontFamily: "Inter_800ExtraBold", fontSize: 21, letterSpacing: 0 },
  zoneArea: { fontFamily: "Inter_500Medium", fontSize: 13, lineHeight: 19, marginTop: 2 },
  streetType: { fontFamily: "Inter_800ExtraBold", fontSize: 10, letterSpacing: 0, marginTop: 4, textTransform: "uppercase" },
  scoreBox: { width: 58, height: 58, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  score: { fontFamily: "Inter_800ExtraBold", fontSize: 23 },
  scoreCaption: { fontFamily: "Inter_800ExtraBold", fontSize: 9, marginTop: -2 },
  cardMetaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  statusPill: { alignSelf: "flex-start", borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 7, maxWidth: "100%" },
  statusText: { fontFamily: "Inter_700Bold", fontSize: 12 },
  summary: { fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 21 },
  bestForLabel: { fontFamily: "Inter_800ExtraBold", fontSize: 11, letterSpacing: 0 },
  bestFor: { fontFamily: "Inter_600SemiBold", fontSize: 14, lineHeight: 20, marginTop: -8 },
  cautionList: { gap: 7 },
  cautionRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  cautionText: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18 },
  takeMeButton: { minHeight: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, marginTop: 2, backgroundColor: "#16A34A" },
  takeMeText: { color: "#fff", fontFamily: "Inter_800ExtraBold", fontSize: 15 },
});
