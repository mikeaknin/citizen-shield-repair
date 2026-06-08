import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePasscode } from "@/context/PasscodeContext";

const PIN_LENGTH = 4;
const NUMPAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function PasscodeScreen() {
  const { unlock, verifyCurrentPin, tryBiometric, biometricAvailable } = usePasscode();
  const insets = useSafeAreaInsets();
  const [digits, setDigits] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (biometricAvailable && Platform.OS !== "web") {
      setTimeout(() => tryBiometric(), 400);
    }
  }, [biometricAvailable, tryBiometric]);

  const shake = useCallback(() => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 12, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -12, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 9, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -9, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  const handleDigit = useCallback(
    async (d: string) => {
      if (digits.length >= PIN_LENGTH) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const next = [...digits, d];
      setDigits(next);
      setError(false);

      if (next.length === PIN_LENGTH) {
        const ok = await verifyCurrentPin(next.join(""));
        if (ok) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          unlock();
        } else {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          shake();
          setError(true);
          setAttempts((a) => a + 1);
          setTimeout(() => setDigits([]), 600);
        }
      }
    },
    [digits, verifyCurrentPin, unlock, shake],
  );

  const handleDelete = useCallback(() => {
    if (digits.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDigits((d) => d.slice(0, -1));
    setError(false);
  }, [digits]);

  const handleForgot = () => {
    Alert.alert(
      "Forgot Passcode?",
      "Your passcode is stored only on this device and cannot be recovered. To reset it, reinstall the app — note that all local session history will be lost.",
      [{ text: "OK" }],
    );
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <View style={styles.brandRow}>
        <Image source={require("@/assets/images/icon.png")} style={styles.shieldWrap} />
        <Text style={styles.brandName}>Citizen Shield</Text>
        <Text style={styles.brandSub}>KNOW YOUR RIGHTS</Text>
      </View>

      <Text style={[styles.prompt, error && styles.promptError]}>
        {error ? "Incorrect passcode — try again" : "Enter your passcode"}
      </Text>

      <Animated.View
        style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}
      >
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              digits.length > i ? styles.dotFilled : styles.dotEmpty,
              error && digits.length > i && styles.dotError,
            ]}
          />
        ))}
      </Animated.View>

      <View style={styles.numpad}>
        {[0, 1, 2].map((row) => (
          <View key={row} style={styles.numpadRow}>
            {NUMPAD.slice(row * 3, row * 3 + 3).map((key) => (
              <TouchableOpacity
                key={key}
                style={styles.key}
                onPress={() => handleDigit(key)}
                activeOpacity={0.65}
              >
                <Text style={styles.keyText}>{key}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}

        <View style={styles.numpadRow}>
          {biometricAvailable && Platform.OS !== "web" ? (
            <TouchableOpacity
              style={styles.key}
              onPress={tryBiometric}
              activeOpacity={0.65}
            >
              <Feather name="eye" size={22} color="#EF4444" />
            </TouchableOpacity>
          ) : (
            <View style={styles.key} />
          )}
          <TouchableOpacity
            style={styles.key}
            onPress={() => handleDigit("0")}
            activeOpacity={0.65}
          >
            <Text style={styles.keyText}>0</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.key}
            onPress={handleDelete}
            activeOpacity={0.65}
          >
            <Feather name="delete" size={22} color="#A3A3A3" />
          </TouchableOpacity>
        </View>
      </View>

      {attempts >= 3 && (
        <TouchableOpacity onPress={handleForgot} style={styles.forgotBtn}>
          <Text style={styles.forgotText}>Forgot passcode?</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#000000",
    alignItems: "center",
    zIndex: 9999,
  },
  brandRow: { alignItems: "center", gap: 8, marginBottom: 40 },
  shieldWrap: {
    width: 72,
    height: 72,
    borderRadius: 22,
    marginBottom: 4,
  },
  brandName: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: "#FAFAFA",
    letterSpacing: -0.5,
  },
  brandSub: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#A3A3A3",
    letterSpacing: 2,
  },
  prompt: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "#A3A3A3",
    marginBottom: 28,
  },
  promptError: { color: "#EF4444" },
  dotsRow: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 48,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  dotEmpty: {
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#3F3F46",
  },
  dotFilled: { backgroundColor: "#EF4444" },
  dotError: { backgroundColor: "#EF4444" },
  numpad: { gap: 12, alignItems: "center" },
  numpadRow: { flexDirection: "row", gap: 16 },
  key: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#141414",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#2A2A2A",
  },
  keyText: {
    fontSize: 26,
    fontFamily: "Inter_400Regular",
    color: "#FAFAFA",
  },
  forgotBtn: { marginTop: 32 },
  forgotText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "#EF4444",
    textDecorationLine: "underline",
  },
});
