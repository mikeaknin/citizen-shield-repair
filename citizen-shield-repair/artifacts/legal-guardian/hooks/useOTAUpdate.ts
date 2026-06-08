import * as Updates from "expo-updates";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

export type UpdateState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "downloading" }
  | { status: "ready" }
  | { status: "error"; message: string };

export function useOTAUpdate() {
  const [state, setState] = useState<UpdateState>({ status: "idle" });

  const checkAndApplyUpdate = async () => {
    if (Platform.OS === "web") return;
    if (__DEV__) return;

    try {
      setState({ status: "checking" });
      const result = await Updates.checkForUpdateAsync();

      if (!result.isAvailable) {
        setState({ status: "idle" });
        return;
      }

      setState({ status: "downloading" });
      await Updates.fetchUpdateAsync();
      setState({ status: "ready" });
    } catch {
      setState({ status: "idle" });
    }
  };

  const applyUpdate = async () => {
    try {
      await Updates.reloadAsync();
    } catch {}
  };

  useEffect(() => {
    checkAndApplyUpdate();
  }, []);

  return { state, applyUpdate, checkAndApplyUpdate };
}
