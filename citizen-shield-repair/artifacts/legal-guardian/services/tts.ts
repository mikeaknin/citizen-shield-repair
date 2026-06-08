import * as Speech from "expo-speech";

import { CoachingLanguage, Scenario, getScenarioCopy } from "@/data/guidanceData";

export type TTSOptions = {
  rate?: number;
  pitch?: number;
  language?: string;
};

const defaultOptions: TTSOptions = {
  rate: 0.9,
  pitch: 1.0,
  language: "en-US",
};

function languageToVoice(language: CoachingLanguage): string {
  return language === "es" ? "es-US" : "en-US";
}

export function speakGuidance(
  scenario: Scenario,
  options?: TTSOptions,
  extraText?: string,
  coachingLanguage: CoachingLanguage = "en",
) {
  Speech.stop();

  const opts = { ...defaultOptions, language: languageToVoice(coachingLanguage), ...options };
  const copy = getScenarioCopy(scenario, coachingLanguage);
  const prefix = coachingLanguage === "es" ? "Información de derechos. " : "";

  const canSayText =
    copy.canSay.length > 0
      ? coachingLanguage === "es"
        ? `Puedes decir: ${copy.canSay.slice(0, 2).join(". O: ")}.`
        : `You can say: ${copy.canSay.slice(0, 2).join(". Or: ")}.`
      : "";

  const text = `${prefix}${copy.guidance} ${canSayText} ${extraText ?? ""}`;

  Speech.speak(text, {
    rate: opts.rate,
    pitch: opts.pitch,
    language: opts.language,
  });
}

export function speakText(text: string, options?: TTSOptions) {
  Speech.stop();
  Speech.speak(text, { ...defaultOptions, ...options });
}

export function stopSpeaking() {
  Speech.stop();
}

export async function isSpeaking(): Promise<boolean> {
  return Speech.isSpeakingAsync();
}
