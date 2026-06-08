import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { OnboardingGate } from "@/components/OnboardingGate";
import { PasscodeScreen } from "@/components/PasscodeScreen";
import { AppProvider } from "@/context/AppContext";
import { PasscodeProvider, usePasscode } from "@/context/PasscodeContext";
import { useOTAUpdate } from "@/hooks/useOTAUpdate";
import { requestNotificationPermissions } from "@/services/notifications";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function UpdateBanner() {
  const { state, applyUpdate } = useOTAUpdate();
  const insets = useSafeAreaInsets();

  if (state.status !== "ready" && state.status !== "downloading") return null;

  return (
    <View style={[styles.updateBanner, { top: insets.top + 8 }]}>
      {state.status === "downloading" ? (
        <Text style={styles.updateText}>Downloading update…</Text>
      ) : (
        <>
          <Text style={styles.updateText}>A new version is ready</Text>
          <Pressable onPress={applyUpdate} style={styles.updateButton}>
            <Text style={styles.updateButtonText}>Restart to update</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

function LockOverlay() {
  const { isLocked, hasPasscode } = usePasscode();
  if (!isLocked || !hasPasscode) return null;
  return <PasscodeScreen />;
}

function RootLayoutNav() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      <UpdateBanner />
      <OnboardingGate />
      <LockOverlay />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    if (Platform.OS !== "web") {
      requestNotificationPermissions();
    }
  }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <AppProvider>
                <PasscodeProvider>
                  <RootLayoutNav />
                </PasscodeProvider>
              </AppProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  updateBanner: {
    position: "absolute",
    left: 16,
    right: 16,
    backgroundColor: "#7F1D1D",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 9999,
  },
  updateText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  updateButton: {
    backgroundColor: "#DC2626",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 12,
  },
  updateButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
});
