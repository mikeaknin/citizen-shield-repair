import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const checks = [
  { id: "lit", label: "Street is well lit", weight: 18 },
  { id: "people", label: "Other people are nearby", weight: 16 },
  { id: "visible", label: "Car is visible from businesses or apartment windows", weight: 14 },
  { id: "signs", label: "Signs and tow rules are clear", weight: 12 },
  { id: "bags", label: "No bags or valuables visible", weight: 18 },
  { id: "exit", label: "Fast walk route back to car", weight: 12 },
  { id: "apartment", label: "Apartment block has cameras, entrances, or resident eyes", weight: 10 },
  { id: "gut", label: "Area passes the gut check", weight: 10 },
];

export default function StreetCheckScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [checked, setChecked] = useState<Record<string, boolean>>({
    lit: true,
    bags: true,
  });

  const score = useMemo(
    () => checks.reduce((sum, item) => sum + (checked[item.id] ? item.weight : 0), 0),
    [checked],
  );
  const label = score >= 78 ? "Looks reasonable" : score >= 55 ? "Improve the spot" : "Choose another block";
  const accent = score >= 78 ? "#22C55E" : score >= 55 ? "#F59E0B" : "#EF4444";

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 110 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.eyebrow, { color: colors.primary }]}>WORLD CUP STREET CHECK</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>Before you walk away</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Venice fan-zone parking means people will use any open curb, including apartment streets like Alberta. Check the exact block before leaving the car.
        </Text>
      </View>

      <View style={[styles.scoreCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.bigScore, { borderColor: accent }]}>
          <Text style={styles.bigScoreText}>{score}</Text>
        </View>
        <View style={styles.scoreCopy}>
          <Text style={[styles.scoreLabel, { color: accent }]}>{label}</Text>
          <Text style={[styles.scoreSub, { color: colors.mutedForeground }]}>
            Street-level confidence based on visibility, lighting, exit path, valuables, and apartment-block sightlines.
          </Text>
        </View>
      </View>

      <View style={styles.checkList}>
        {checks.map((item) => {
          const active = checked[item.id];
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                setChecked((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                Haptics.selectionAsync();
              }}
              style={[
                styles.checkRow,
                {
                  backgroundColor: active ? colors.primary + "16" : colors.card,
                  borderColor: active ? colors.primary + "55" : colors.border,
                },
              ]}
            >
              <View style={[styles.checkIcon, { backgroundColor: active ? colors.primary : colors.muted }]}>
                <Feather name={active ? "check" : "circle"} size={17} color={active ? "#fff" : colors.mutedForeground} />
              </View>
              <Text style={[styles.checkText, { color: colors.foreground }]}>{item.label}</Text>
              <Text style={[styles.weight, { color: colors.mutedForeground }]}>+{item.weight}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.warning, { backgroundColor: "#451A03", borderColor: "#F59E0B66" }]}>
        <Feather name="alert-triangle" size={18} color="#FBBF24" />
        <Text style={styles.warningText}>
          Safe Park should support judgment, not override it. If a block feels off, move even if the score looks decent.
        </Text>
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
  scoreCard: { borderWidth: 1, borderRadius: 16, padding: 16, flexDirection: "row", alignItems: "center", gap: 15 },
  bigScore: { width: 88, height: 88, borderRadius: 44, borderWidth: 8, alignItems: "center", justifyContent: "center" },
  bigScoreText: { color: "#fff", fontFamily: "Inter_800ExtraBold", fontSize: 30 },
  scoreCopy: { flex: 1, gap: 6 },
  scoreLabel: { fontFamily: "Inter_800ExtraBold", fontSize: 19 },
  scoreSub: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  checkList: { gap: 9 },
  checkRow: { minHeight: 58, borderRadius: 14, borderWidth: 1, paddingHorizontal: 13, flexDirection: "row", alignItems: "center", gap: 11 },
  checkIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  checkText: { flex: 1, fontFamily: "Inter_600SemiBold", fontSize: 15, lineHeight: 20 },
  weight: { fontFamily: "Inter_700Bold", fontSize: 13 },
  warning: { borderWidth: 1, borderRadius: 14, padding: 14, flexDirection: "row", alignItems: "flex-start", gap: 10 },
  warningText: { flex: 1, color: "#FEF3C7", fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 20 },
});
