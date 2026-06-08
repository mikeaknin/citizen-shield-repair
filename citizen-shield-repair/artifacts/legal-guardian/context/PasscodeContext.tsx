import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState, AppStateStatus, Platform } from "react-native";

import {
  authenticateWithBiometrics,
  getStoredPin,
  isBiometricAvailable,
  removePin,
  savePin,
  verifyPin,
} from "@/services/passcode";

type PasscodeContextType = {
  isLocked: boolean;
  hasPasscode: boolean;
  biometricAvailable: boolean;
  unlock: () => void;
  lock: () => void;
  setupPasscode: (pin: string) => Promise<void>;
  removePasscode: (pin: string) => Promise<boolean>;
  verifyCurrentPin: (pin: string) => Promise<boolean>;
  tryBiometric: () => Promise<boolean>;
};

const PasscodeContext = createContext<PasscodeContextType | null>(null);

const LOCK_AFTER_BACKGROUND_MS = 5000;

export function PasscodeProvider({ children }: { children: React.ReactNode }) {
  const [isLocked, setIsLocked] = useState(false);
  const [hasPasscode, setHasPasscode] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const backgroundTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasPasscodeRef = useRef(false);

  useEffect(() => {
    async function init() {
      const pin = await getStoredPin();
      const hasBio = await isBiometricAvailable();
      const hasPIN = pin !== null;
      setHasPasscode(hasPIN);
      hasPasscodeRef.current = hasPIN;
      setBiometricAvailable(hasBio);
      if (hasPIN) {
        setIsLocked(true);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") return;

    const handleAppState = (next: AppStateStatus) => {
      if (next === "background" || next === "inactive") {
        if (hasPasscodeRef.current) {
          backgroundTimer.current = setTimeout(() => {
            setIsLocked(true);
          }, LOCK_AFTER_BACKGROUND_MS);
        }
      } else if (next === "active") {
        if (backgroundTimer.current) {
          clearTimeout(backgroundTimer.current);
          backgroundTimer.current = null;
        }
      }
    };

    const sub = AppState.addEventListener("change", handleAppState);
    return () => {
      sub.remove();
      if (backgroundTimer.current) clearTimeout(backgroundTimer.current);
    };
  }, []);

  const unlock = useCallback(() => setIsLocked(false), []);

  const lock = useCallback(() => {
    if (hasPasscodeRef.current) setIsLocked(true);
  }, []);

  const setupPasscode = useCallback(async (pin: string) => {
    await savePin(pin);
    setHasPasscode(true);
    hasPasscodeRef.current = true;
  }, []);

  const removePasscode = useCallback(async (pin: string): Promise<boolean> => {
    const ok = await verifyPin(pin);
    if (!ok) return false;
    await removePin();
    setHasPasscode(false);
    hasPasscodeRef.current = false;
    setIsLocked(false);
    return true;
  }, []);

  const verifyCurrentPin = useCallback(async (pin: string): Promise<boolean> => {
    return verifyPin(pin);
  }, []);

  const tryBiometric = useCallback(async (): Promise<boolean> => {
    const ok = await authenticateWithBiometrics();
    if (ok) setIsLocked(false);
    return ok;
  }, []);

  return (
    <PasscodeContext.Provider
      value={{
        isLocked,
        hasPasscode,
        biometricAvailable,
        unlock,
        lock,
        setupPasscode,
        removePasscode,
        verifyCurrentPin,
        tryBiometric,
      }}
    >
      {children}
    </PasscodeContext.Provider>
  );
}

export function usePasscode() {
  const ctx = useContext(PasscodeContext);
  if (!ctx) throw new Error("usePasscode must be used inside PasscodeProvider");
  return ctx;
}
