import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const ONBOARDING_KEY = "@safe_park_onboarding_v1";

const safetyItems = [
  {
    icon: "map-pin" as const,
    title: "Start with the map",
    text: "Safe Park compares nearby Venice parking zones first, then helps you judge the exact block before walking away.",
  },
  {
    icon: "eye" as const,
    title: "Visibility beats vibes",
    text: "Lighting, open businesses, visible sightlines, and foot traffic matter more than whether a street looks quiet.",
  },
  {
    icon: "briefcase" as const,
    title: "Break-in anxiety is real",
    text: "The app is designed around the moment you leave the car: no visible valuables, clear signs, and a safe return route.",
  },
  {
    icon: "alert-triangle" as const,
    title: "Move if it feels wrong",
    text: "Scores support judgment. If a block feels off, choose another block or a paid lot.",
  },
];

export function OnboardingGate() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_KEY)
      .then((value) => setAccepted(value === "accepted"))
      .finally(() => setLoading(false));
  }, []);

  const accept = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await AsyncStorage.setItem(ONBOARDING_KEY, "accepted");
    setAccepted(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  if (loading) {
    return (
      <View style={[styles.loadingOverlay, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (accepted) return null;

  return (
    <View style={[styles.overlay, { backgroundColor: colors.background, paddingTop: insets.top + 18 }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Image source={require("@/assets/images/icon.png")} style={styles.heroIcon} />
          <Text style={[styles.title, { color: colors.foreground }]}>Safe Park</Text>
          <Text style={styles.eventTag}>Venice fan-zone edition</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Venice-first parking safety checks for unfamiliar blocks, event nights, and the walk-away car-break-in worry.
          </Text>
        </View>

        <View style={styles.itemList}>
          {safetyItems.map((item) => (
            <View key={item.title} style={[styles.item, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.itemIcon, { backgroundColor: colors.primary + "12" }]}>
                <Feather name={item.icon} size={17} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemTitle, { color: colors.foreground }]}>{item.title}</Text>
                <Text style={[styles.itemText, { color: colors.mutedForeground }]}>{item.text}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={[styles.disclaimerBox, { backgroundColor: colors.accent + "10", borderColor: colors.accent + "30" }]}>
          <Feather name="alert-triangle" size={16} color={colors.accent} />
          <Text style={[styles.disclaimerText, { color: colors.foreground }]}>
            This prototype uses local scoring fixtures. Before real launch, connect live public data and clearly explain confidence,
            freshness, and data gaps.
          </Text>
        </View>

        <Pressable
          onPress={accept}
          style={[styles.acceptButton, { backgroundColor: colors.primary }]}
        >
          <Feather name="check-circle" size={18} color="#fff" />
          <Text style={styles.acceptText}>Start Checking</Text>
        </Pressable>

        <Text style={[styles.footerText, { color: colors.mutedForeground }]}>
          Scores are directional, not guarantees. Prioritize your own comfort and move the car when unsure.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10000,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10000,
  },
  content: {
    paddingHorizontal: 20,
    gap: 16,
  },
  hero: {
    alignItems: "center",
    paddingTop: Platform.OS === "web" ? 20 : 10,
    paddingBottom: 6,
  },
  heroIcon: {
    width: 68,
    height: 68,
    borderRadius: 18,
    marginBottom: 14,
  },
  title: {
    fontSize: 30,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0,
  },
  eventTag: {
    color: "#FACC15",
    fontSize: 12,
    fontFamily: "Inter_800ExtraBold",
    letterSpacing: 0,
    marginTop: 6,
    textTransform: "uppercase",
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
    textAlign: "center",
    marginTop: 8,
    maxWidth: 440,
  },
  itemList: {
    gap: 10,
  },
  item: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  itemTitle: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  itemText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },
  disclaimerBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  disclaimerText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 19,
  },
  acceptButton: {
    minHeight: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  acceptText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  footerText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
    textAlign: "center",
    paddingHorizontal: 12,
  },
});
