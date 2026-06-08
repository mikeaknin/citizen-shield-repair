import { Platform } from "react-native";

import { Scenario, scenarioCategories } from "@/data/guidanceData";

export type SpeechEvent = {
  onTranscript: (text: string, isFinal: boolean) => void;
  onMatch: (scenario: Scenario, matchedText: string) => void;
  onError: (error: string) => void;
  onStateChange: (listening: boolean) => void;
};

const KEYWORD_MAP: Array<{ keywords: string[]; scenarioId: string }> = [
  { keywords: ["license", "registration", "license and registration", "insurance"], scenarioId: "t1" },
  { keywords: ["do you know why i stopped", "why i pulled you over", "why i stopped you"], scenarioId: "t2" },
  { keywords: ["step out", "get out of the car", "step out of the vehicle", "exit the vehicle"], scenarioId: "t3" },
  { keywords: ["search your car", "search the vehicle", "can i search", "look in your car"], scenarioId: "t4" },
  { keywords: ["been drinking", "have you been drinking", "how much have you had to drink", "smell alcohol"], scenarioId: "t5" },
  { keywords: ["stop can i talk", "can i talk to you", "hey stop", "excuse me sir", "excuse me ma'am"], scenarioId: "f1" },
  { keywords: ["what's your name", "whats your name", "show me your id", "show id", "identify yourself"], scenarioId: "f2" },
  { keywords: ["where are you going", "what are you doing", "where you headed"], scenarioId: "f3" },
  { keywords: ["pat you down", "search you", "frisk", "going to search"], scenarioId: "f4" },
  { keywords: ["open the door", "police open up", "police open the door"], scenarioId: "h1" },
  { keywords: ["we have a warrant", "i have a warrant", "search warrant", "arrest warrant"], scenarioId: "h2" },
  { keywords: ["can we come in", "can i come in", "can i enter"], scenarioId: "h3" },
  { keywords: ["you're under arrest", "youre under arrest", "placing you under arrest", "you are under arrest"], scenarioId: "a1" },
  { keywords: ["tell your side", "tell us what happened", "what's your side", "explain what happened"], scenarioId: "a2" },
  { keywords: ["just a few questions", "answer a few questions", "talk to us", "want to ask you"], scenarioId: "a3" },
  { keywords: ["stop recording", "put the phone away", "put that away", "stop filming"], scenarioId: "r1" },
  { keywords: ["give me your phone", "hand over the phone", "give me that phone"], scenarioId: "r2" },
];

const allScenarios = scenarioCategories.flatMap((c) => c.scenarios);

function findScenarioById(id: string): Scenario | undefined {
  return allScenarios.find((s) => s.id === id);
}

export function matchTranscript(text: string): { scenario: Scenario; matched: string } | null {
  const normalized = text.toLowerCase().replace(/[^a-z0-9\s']/g, "");
  for (const entry of KEYWORD_MAP) {
    for (const keyword of entry.keywords) {
      if (normalized.includes(keyword)) {
        const scenario = findScenarioById(entry.scenarioId);
        if (scenario) return { scenario, matched: keyword };
      }
    }
  }
  return null;
}

type SpeechRecognitionInstance = {
  start: () => void;
  stop: () => void;
  isSupported: boolean;
};

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionAPI;
    webkitSpeechRecognition: new () => SpeechRecognitionAPI;
  }
}

interface SpeechRecognitionAPI {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  [index: number]: { transcript: string };
}

let recentMatchIds = new Set<string>();
let matchCooldownTimer: ReturnType<typeof setTimeout> | null = null;

function throttleMatch(scenarioId: string): boolean {
  if (recentMatchIds.has(scenarioId)) return false;
  recentMatchIds.add(scenarioId);
  if (matchCooldownTimer) clearTimeout(matchCooldownTimer);
  matchCooldownTimer = setTimeout(() => {
    recentMatchIds.clear();
    matchCooldownTimer = null;
  }, 20000);
  return true;
}

function createWebSpeechRecognition(events: SpeechEvent): SpeechRecognitionInstance {
  const SpeechRecognitionCtor =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognitionCtor) {
    return {
      start: () => events.onError("Speech recognition is not supported in this browser. Use Chrome or Safari."),
      stop: () => {},
      isSupported: false,
    };
  }

  const recognition = new SpeechRecognitionCtor();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = "en-US";
  recognition.maxAlternatives = 1;

  let active = false;
  let shouldKeepListening = false;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;

  recognition.onstart = () => {
    active = true;
    events.onStateChange(true);
  };

  recognition.onresult = (event: SpeechRecognitionEvent) => {
    let interimText = "";
    let finalText = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalText += transcript;
      else interimText += transcript;
    }
    const text = finalText || interimText;
    if (text) {
      events.onTranscript(text, !!finalText);
      const match = matchTranscript(text);
      if (match && throttleMatch(match.scenario.id)) {
        events.onMatch(match.scenario, match.matched);
      }
    }
  };

  recognition.onerror = (event) => {
    if (event.error === "no-speech") return;
    if (event.error === "aborted") {
      events.onStateChange(false);
      return;
    }
    events.onError(`Speech recognition error: ${event.error}`);
  };

  recognition.onend = () => {
    active = false;
    events.onStateChange(false);
    if (restartTimer) clearTimeout(restartTimer);

    if (!shouldKeepListening) {
      restartTimer = null;
      return;
    }

    restartTimer = setTimeout(() => {
      if (shouldKeepListening && !active) {
        try {
          recognition.start();
        } catch {}
      }
    }, 650);
  };

  return {
    start: () => {
      recentMatchIds.clear();
      shouldKeepListening = true;
      if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
      try {
        recognition.start();
      } catch (error) {
        events.onError(
          error instanceof Error
            ? `Speech recognition could not start: ${error.message}`
            : "Speech recognition could not start.",
        );
      }
    },
    stop: () => {
      shouldKeepListening = false;
      if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
      active = false;
      try { recognition.abort(); } catch {}
      events.onStateChange(false);
    },
    isSupported: true,
  };
}

function createNativeSpeechRecognition(events: SpeechEvent): SpeechRecognitionInstance {
  let shouldRestart = false;
  let subscriptions: Array<{ remove: () => void }> = [];

  const startListening = async () => {
    try {
      const { ExpoSpeechRecognitionModule } = await import("expo-speech-recognition");

      const { status } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (status !== "granted") {
        events.onError("Microphone permission is required for speech detection.");
        events.onStateChange(false);
        return;
      }

      subscriptions.forEach((s) => s.remove());
      subscriptions = [];

      const resultSub = ExpoSpeechRecognitionModule.addListener("result", (event: any) => {
        const result = event.results?.[0];
        if (!result) return;
        const transcript: string = result.transcript ?? "";
        const isFinal: boolean = event.isFinal ?? false;
        if (!transcript) return;
        events.onTranscript(transcript, isFinal);
        const match = matchTranscript(transcript);
        if (match && throttleMatch(match.scenario.id)) {
          events.onMatch(match.scenario, match.matched);
        }
      });

      const startSub = ExpoSpeechRecognitionModule.addListener("start", () => {
        events.onStateChange(true);
      });

      const errorSub = ExpoSpeechRecognitionModule.addListener("error", (event: any) => {
        if (event.error === "no-speech" || event.error === "aborted") return;
        events.onError(`Speech error: ${event.message || event.error}`);
      });

      const endSub = ExpoSpeechRecognitionModule.addListener("end", () => {
        events.onStateChange(false);
        if (shouldRestart) {
          setTimeout(() => {
            if (shouldRestart) {
              try {
                ExpoSpeechRecognitionModule.start({
                  lang: "en-US",
                  interimResults: true,
                  continuous: false,
                });
              } catch {}
            }
          }, 400);
        }
      });

      subscriptions = [resultSub, startSub, errorSub, endSub];

      ExpoSpeechRecognitionModule.start({
        lang: "en-US",
        interimResults: true,
        continuous: false,
      });
    } catch {
      events.onStateChange(false);
      events.onError(
        "Live speech detection requires the full app build. Use the manual phrase selector below while testing in Expo Go.",
      );
    }
  };

  return {
    start: () => {
      recentMatchIds.clear();
      shouldRestart = true;
      startListening();
    },
    stop: () => {
      shouldRestart = false;
      subscriptions.forEach((s) => s.remove());
      subscriptions = [];
      import("expo-speech-recognition")
        .then(({ ExpoSpeechRecognitionModule }) => {
          try { ExpoSpeechRecognitionModule.stop(); } catch {}
        })
        .catch(() => {});
      events.onStateChange(false);
    },
    isSupported: true,
  };
}

export function createSpeechRecognition(events: SpeechEvent): SpeechRecognitionInstance {
  if (Platform.OS === "web") {
    return createWebSpeechRecognition(events);
  }
  return createNativeSpeechRecognition(events);
}
