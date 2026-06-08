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

const ONBOARDING_KEY = "@legal_guardian_onboarding_v1";

const safetyItems = [
  {
    icon: "shield" as const,
    title: "Stay calm and follow lawful orders",
    text: "Shield Mode gives informational prompts. It should not be used to resist, escalate, or ignore lawful instructions.",
  },
  {
    icon: "mic" as const,
    title: "Mic is only for Shield Mode",
    text: "Transcripts and saved stop reports are created when you activate monitoring. You can still test with demo phrases.",
  },
  {
    icon: "book-open" as const,
    title: "Information, not legal advice",
    text: "Rights and AI analysis are educational. Laws vary by jurisdiction, and a licensed attorney should review specific situations.",
  },
  {
    icon: "lock" as const,
    title: "Protect sensitive reports",
    text: "History stays on this device/browser storage. Add a passcode in History before relying on saved reports.",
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
          <Text style={[styles.title, { color: colors.foreground }]}>Citizen Shield</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Real-time rights information for stressful encounters. Use it calmly, safely, and with clear expectations.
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
            Do not argue with officers or ignore lawful commands because of this app. If you feel unsafe, prioritize safety,
            comply calmly, and preserve details for review afterward.
          </Text>
        </View>

        <Pressable
          onPress={accept}
          style={[styles.acceptButton, { backgroundColor: colors.primary }]}
        >
          <Feather name="check-circle" size={18} color="#fff" />
          <Text style={styles.acceptText}>I Understand - Continue</Text>
        </Pressable>

        <Text style={[styles.footerText, { color: colors.mutedForeground }]}>
          You can review rights, history, and privacy-sensitive settings anytime inside the app.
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
