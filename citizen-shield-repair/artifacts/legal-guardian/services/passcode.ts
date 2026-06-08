import { Platform } from "react-native";

const PIN_KEY = "@lg_passcode_pin";

export async function getStoredPin(): Promise<string | null> {
  if (Platform.OS === "web") return null;
  try {
    const SecureStore = await import("expo-secure-store");
    return await SecureStore.getItemAsync(PIN_KEY);
  } catch {
    return null;
  }
}

export async function savePin(pin: string): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const SecureStore = await import("expo-secure-store");
    await SecureStore.setItemAsync(PIN_KEY, pin);
  } catch {}
}

export async function removePin(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const SecureStore = await import("expo-secure-store");
    await SecureStore.deleteItemAsync(PIN_KEY);
  } catch {}
}

export async function verifyPin(entered: string): Promise<boolean> {
  const stored = await getStoredPin();
  return stored !== null && stored === entered;
}

export async function isBiometricAvailable(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const LocalAuthentication = await import("expo-local-authentication");
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return compatible && enrolled;
  } catch {
    return false;
  }
}

export async function authenticateWithBiometrics(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const LocalAuthentication = await import("expo-local-authentication");
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Unlock Citizen Shield",
      fallbackLabel: "Use Passcode",
      disableDeviceFallback: false,
    });
    return result.success;
  } catch {
    return false;
  }
}
