import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useRef, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePasscode } from "@/context/PasscodeContext";
import { useColors } from "@/hooks/useColors";

const PIN_LENGTH = 4;
const NUMPAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

type Mode = "enter-new" | "confirm-new" | "verify-old" | "verify-remove";

type Props = {
  visible: boolean;
  flow: "setup" | "change" | "remove";
  onClose: () => void;
};

function MiniNumpad({
  digits,
  onDigit,
  onDelete,
}: {
  digits: string[];
  onDigit: (d: string) => void;
  onDelete: () => void;
}) {
  const colors = useColors();
  return (
    <View style={miniStyles.numpad}>
      {[0, 1, 2].map((row) => (
        <View key={row} style={miniStyles.row}>
          {NUMPAD.slice(row * 3, row * 3 + 3).map((key) => (
            <TouchableOpacity
              key={key}
              style={[miniStyles.key, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => onDigit(key)}
              activeOpacity={0.65}
            >
              <Text style={[miniStyles.keyText, { color: colors.foreground }]}>{key}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}
      <View style={miniStyles.row}>
        <View style={miniStyles.key} />
        <TouchableOpacity
          style={[miniStyles.key, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => onDigit("0")}
          activeOpacity={0.65}
        >
          <Text style={[miniStyles.keyText, { color: colors.foreground }]}>0</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[miniStyles.key, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={onDelete}
          activeOpacity={0.65}
        >
          <Feather name="delete" size={18} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function PasscodeSetupModal({ visible, flow, onClose }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setupPasscode, removePasscode, verifyCurrentPin } = usePasscode();

  const getInitialMode = (): Mode => {
    if (flow === "setup") return "enter-new";
    if (flow === "change") return "verify-old";
    return "verify-remove";
  };

  const [mode, setMode] = useState<Mode>(getInitialMode);
  const [digits, setDigits] = useState<string[]>([]);
  const [firstPin, setFirstPin] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const reset = useCallback(() => {
    setDigits([]);
    setError("");
    setSuccess(false);
    setFirstPin("");
    setMode(getInitialMode());
  }, [flow]);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  const shake = useCallback(() => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  const handleDigit = useCallback(
    async (d: string) => {
      if (digits.length >= PIN_LENGTH) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const next = [...digits, d];
      setDigits(next);
      setError("");

      if (next.length < PIN_LENGTH) return;

      const pin = next.join("");

      if (mode === "enter-new") {
        setFirstPin(pin);
        setDigits([]);
        setMode("confirm-new");
        return;
      }

      if (mode === "confirm-new") {
        if (pin !== firstPin) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          shake();
          setError("Passcodes don't match — try again");
          setTimeout(() => setDigits([]), 600);
          return;
        }
        await setupPasscode(pin);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setSuccess(true);
        setTimeout(() => handleClose(), 1200);
        return;
      }

      if (mode === "verify-old") {
        const ok = await verifyCurrentPin(pin);
        if (!ok) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          shake();
          setError("Incorrect passcode");
          setTimeout(() => setDigits([]), 600);
          return;
        }
        setDigits([]);
        setMode("enter-new");
        return;
      }

      if (mode === "verify-remove") {
        const ok = await removePasscode(pin);
        if (!ok) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          shake();
          setError("Incorrect passcode");
          setTimeout(() => setDigits([]), 600);
          return;
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setSuccess(true);
        setTimeout(() => handleClose(), 1200);
        return;
      }
    },
    [digits, mode, firstPin, setupPasscode, removePasscode, verifyCurrentPin, handleClose, shake],
  );

  const handleDelete = useCallback(() => {
    if (digits.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDigits((d) => d.slice(0, -1));
    setError("");
  }, [digits]);

  const modeLabel: Record<Mode, string> = {
    "enter-new": "Enter new passcode",
    "confirm-new": "Confirm new passcode",
    "verify-old": "Enter current passcode",
    "verify-remove": "Enter passcode to remove",
  };

  const flowTitle: Record<Props["flow"], string> = {
    setup: "Set Passcode",
    change: "Change Passcode",
    remove: "Remove Passcode",
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 },
        ]}
      >
        <View style={styles.modalHeader}>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>
            {flowTitle[flow]}
          </Text>
          <TouchableOpacity onPress={handleClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        {success ? (
          <View style={styles.successBox}>
            <View style={[styles.successIcon, { backgroundColor: colors.success + "18" }]}>
              <Feather name="check-circle" size={40} color={colors.success} />
            </View>
            <Text style={[styles.successText, { color: colors.foreground }]}>
              {flow === "remove" ? "Passcode removed" : "Passcode saved"}
            </Text>
          </View>
        ) : (
          <>
            <Text style={[styles.modeLabel, { color: colors.mutedForeground }]}>
              {modeLabel[mode]}
            </Text>

            <Animated.View
              style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}
            >
              {Array.from({ length: PIN_LENGTH }).map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    digits.length > i
                      ? [styles.dotFilled, { backgroundColor: colors.primary }]
                      : [styles.dotEmpty, { borderColor: colors.border }],
                    !!error && digits.length <= i && styles.dotErrorEmpty,
                  ]}
                />
              ))}
            </Animated.View>

            {!!error && (
              <Text style={[styles.errorText, { color: colors.accent }]}>{error}</Text>
            )}

            <MiniNumpad digits={digits} onDigit={handleDigit} onDelete={handleDelete} />
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center" },
  modalHeader: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  modeLabel: { fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 28 },
  dotsRow: { flexDirection: "row", gap: 18, marginBottom: 12 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  dotEmpty: { backgroundColor: "transparent", borderWidth: 2 },
  dotFilled: {},
  dotErrorEmpty: { borderColor: "#EF4444" },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 20, textAlign: "center" },
  successBox: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  successIcon: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  successText: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
});

const miniStyles = StyleSheet.create({
  numpad: { gap: 10, alignItems: "center", marginTop: 12 },
  row: { flexDirection: "row", gap: 12 },
  key: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  keyText: { fontSize: 24, fontFamily: "Inter_400Regular" },
});
