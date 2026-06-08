import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const MONITORING_NOTIFICATION_ID = "lg-monitoring-session";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === "granted") return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === "granted";
  } catch {
    return false;
  }
}

export async function startMonitoringNotification(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: MONITORING_NOTIFICATION_ID,
      content: {
        title: "Citizen Shield is monitoring",
        body: "Listening for police phrases. Your rights are protected.",
        sound: false,
        sticky: true,
        data: { type: "monitoring_active", phraseCount: 0 },
      },
      trigger: null,
    });
  } catch {}
}

export async function updateMonitoringNotification(
  phraseCount: number,
  lastPhrase: string,
): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Notifications.dismissNotificationAsync(MONITORING_NOTIFICATION_ID);
    await Notifications.scheduleNotificationAsync({
      identifier: MONITORING_NOTIFICATION_ID,
      content: {
        title: `Citizen Shield — ${phraseCount} phrase${phraseCount !== 1 ? "s" : ""} detected`,
        body: `Last: "${lastPhrase}" — Tap to see your rights`,
        sound: false,
        sticky: true,
        data: { type: "monitoring_active", phraseCount },
      },
      trigger: null,
    });
  } catch {}
}

export async function stopMonitoringNotification(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Notifications.dismissNotificationAsync(MONITORING_NOTIFICATION_ID);
  } catch {}
}

export async function sendPhraseDetectedNotification(phrase: string): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Rights Alert",
        body: `Detected: "${phrase}" — Tap to view your legal rights`,
        sound: true,
        data: { type: "phrase_detected" },
      },
      trigger: null,
    });
  } catch {}
}

export async function sendEmergencyNotification(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Emergency Alert Sent",
        body: "Your emergency contacts have been notified with your GPS location.",
        sound: true,
        data: { type: "emergency_sent" },
      },
      trigger: null,
    });
  } catch {}
}

export async function sendSessionSavedNotification(phraseCount: number): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Session Saved",
        body:
          phraseCount > 0
            ? `${phraseCount} phrase${phraseCount > 1 ? "s" : ""} detected. Open History to run AI analysis.`
            : "Your monitoring session has been saved to History.",
        sound: false,
        data: { type: "session_saved" },
      },
      trigger: null,
    });
  } catch {}
}
