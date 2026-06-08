import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";
import * as Location from "expo-location";
import * as SMS from "expo-sms";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Alert, Linking, Platform } from "react-native";

import { CoachingLanguage, Scenario, getScenarioCopy } from "@/data/guidanceData";
import { scenarioCategories } from "@/data/guidanceData";
import {
  SavedSession,
  analyzeSession,
  deleteAllSessions as deleteAllSessionsStorage,
  deleteSession as deleteSessionStorage,
  getSessions,
  saveSession,
} from "@/data/sessionStorage";
import {
  sendEmergencyNotification,
  sendPhraseDetectedNotification,
  sendSessionSavedNotification,
  startMonitoringNotification,
  stopMonitoringNotification,
  updateMonitoringNotification,
} from "@/services/notifications";
import { speakGuidance, stopSpeaking } from "@/services/tts";

export type Contact = {
  id: string;
  name: string;
  phone: string;
  relationship?: string;
};

export type SessionLog = {
  id: string;
  timestamp: Date;
  phrase: string;
  guidance: string;
};

type AppContextType = {
  isActive: boolean;
  isRecording: boolean;
  currentGuidance: Scenario | null;
  sessionLog: SessionLog[];
  contacts: Contact[];
  recordingDuration: number;
  recordingUri: string | null;
  ttsEnabled: boolean;
  savedSessions: SavedSession[];
  liveTranscript: string;
  jurisdiction: string;
  coachingLanguage: CoachingLanguage;
  setLiveTranscript: (text: string) => void;
  setJurisdiction: (value: string) => void;
  setCoachingLanguage: (value: CoachingLanguage) => void;
  createDemoStopSession: () => Promise<SavedSession>;
  toggleTTS: () => void;
  toggleActive: () => Promise<void>;
  selectGuidance: (scenario: Scenario, autoSpeak?: boolean, heardPhrase?: string) => void;
  clearGuidance: () => void;
  addContact: (contact: Omit<Contact, "id">) => Promise<void>;
  removeContact: (id: string) => Promise<void>;
  sendEmergencyAlert: () => Promise<void>;
  removeSession: (id: string) => Promise<void>;
  removeAllSessions: () => Promise<void>;
  refreshSessions: () => Promise<void>;
};

const AppContext = createContext<AppContextType | null>(null);

const CONTACTS_KEY = "@legal_guardian_contacts";
const JURISDICTION_KEY = "@legal_guardian_jurisdiction";
const COACHING_LANGUAGE_KEY = "@citizen_shield_coaching_language";

function findScenario(id: string): Scenario {
  const scenario = scenarioCategories.flatMap((category) => category.scenarios).find((item) => item.id === id);
  if (!scenario) throw new Error(`Missing demo scenario: ${id}`);
  return scenario;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isActive, setIsActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [currentGuidance, setCurrentGuidance] = useState<Scenario | null>(null);
  const [sessionLog, setSessionLog] = useState<SessionLog[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>([]);
  const [liveTranscript, setLiveTranscriptState] = useState("");
  const [jurisdiction, setJurisdictionState] = useState("General U.S.");
  const [coachingLanguage, setCoachingLanguageState] = useState<CoachingLanguage>("en");

  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionStartRef = useRef<Date | null>(null);
  const sessionLogRef = useRef<SessionLog[]>([]);
  const liveTranscriptRef = useRef("");

  useEffect(() => {
    loadContacts();
    loadSessions();
    loadJurisdiction();
    loadCoachingLanguage();
  }, []);

  const loadContacts = async () => {
    try {
      const stored = await AsyncStorage.getItem(CONTACTS_KEY);
      if (stored) setContacts(JSON.parse(stored));
    } catch {}
  };

  const loadSessions = async () => {
    const sessions = await getSessions();
    setSavedSessions(sessions);
  };

  const loadJurisdiction = async () => {
    try {
      const stored = await AsyncStorage.getItem(JURISDICTION_KEY);
      if (stored) setJurisdictionState(stored);
    } catch {}
  };

  const loadCoachingLanguage = async () => {
    try {
      const stored = await AsyncStorage.getItem(COACHING_LANGUAGE_KEY);
      if (stored === "en" || stored === "es") setCoachingLanguageState(stored);
    } catch {}
  };

  const saveContacts = async (updated: Contact[]) => {
    try {
      await AsyncStorage.setItem(CONTACTS_KEY, JSON.stringify(updated));
    } catch {}
  };

  const startRecording = async () => {
    try {
      if (Platform.OS !== "web") {
        const { status } = await Audio.requestPermissionsAsync();
        if (status !== "granted") {
          Alert.alert(
            "Microphone Required",
            "Please grant microphone access to record audio.",
          );
          return;
        }
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
        const { recording } = await Audio.Recording.createAsync(
          Audio.RecordingOptionsPresets.HIGH_QUALITY,
        );
        recordingRef.current = recording;
      }

      setIsRecording(true);
      setRecordingDuration(0);
      timerRef.current = setInterval(() => {
        setRecordingDuration((d) => d + 1);
      }, 1000);
    } catch {
      Alert.alert("Recording Error", "Could not start audio recording.");
    }
  };

  const stopRecording = async (): Promise<string | null> => {
    let uri: string | null = null;
    try {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      if (recordingRef.current) {
        await recordingRef.current.stopAndUnloadAsync();
        uri = recordingRef.current.getURI() ?? null;
        setRecordingUri(uri);
        recordingRef.current = null;
        if (Platform.OS !== "web") {
          await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
        }
      }

      setIsRecording(false);
    } catch {}
    return uri;
  };

  const toggleTTS = useCallback(() => {
    setTtsEnabled((prev) => {
      if (prev) stopSpeaking();
      return !prev;
    });
  }, []);

  const toggleActive = useCallback(async () => {
    if (isActive) {
      stopSpeaking();
      stopMonitoringNotification();
      const uri = await stopRecording();
      const duration = recordingDuration;
      const log = sessionLogRef.current;

      if (sessionStartRef.current) {
        const session: SavedSession = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
          startedAt: sessionStartRef.current.toISOString(),
          duration,
          transcript: liveTranscriptRef.current.trim(),
          stopType: "general",
          jurisdiction,
          phrasesDetected: log.map((l) => ({
            id: l.id,
            timestamp: l.timestamp instanceof Date ? l.timestamp.toISOString() : String(l.timestamp),
            phrase: l.phrase,
            guidance: l.guidance,
          })),
          recordingUri: uri,
          analysis: null,
        };
        await saveSession(session);
        setSavedSessions((prev) => [session, ...prev]);
        sessionStartRef.current = null;
        sendSessionSavedNotification(log.length);
      }

      setIsActive(false);
      setCurrentGuidance(null);
      setSessionLog([]);
      setLiveTranscriptState("");
      liveTranscriptRef.current = "";
      sessionLogRef.current = [];
    } else {
      sessionStartRef.current = new Date();
      sessionLogRef.current = [];
      liveTranscriptRef.current = "";
      setLiveTranscriptState("");
      setIsActive(true);
      setSessionLog([]);
      startMonitoringNotification();
      await startRecording();
    }
  }, [isActive, recordingDuration, jurisdiction]);

  const selectGuidance = useCallback(
    (scenario: Scenario, autoSpeak = false, heardPhrase?: string) => {
      const copy = getScenarioCopy(scenario, coachingLanguage);
      setCurrentGuidance(scenario);
      const entry: SessionLog = {
        id: Date.now().toString(),
        timestamp: new Date(),
        phrase: heardPhrase || scenario.policePhrase,
        guidance: copy.guidance,
      };
      setSessionLog((prev) => {
        const updated = [entry, ...prev];
        sessionLogRef.current = updated;
        return updated;
      });
      sendPhraseDetectedNotification(heardPhrase || scenario.policePhrase);
      const updatedCount = sessionLogRef.current.length + 1;
      updateMonitoringNotification(updatedCount, heardPhrase || scenario.policePhrase);
      if (autoSpeak) {
        speakGuidance(scenario, undefined, undefined, coachingLanguage);
      }
    },
    [coachingLanguage],
  );

  const setLiveTranscript = useCallback((text: string) => {
    liveTranscriptRef.current = text;
    setLiveTranscriptState(text);
  }, []);

  const setJurisdiction = useCallback((value: string) => {
    setJurisdictionState(value);
    AsyncStorage.setItem(JURISDICTION_KEY, value).catch(() => {});
  }, []);

  const setCoachingLanguage = useCallback((value: CoachingLanguage) => {
    setCoachingLanguageState(value);
    AsyncStorage.setItem(COACHING_LANGUAGE_KEY, value).catch(() => {});
  }, []);

  const clearGuidance = useCallback(() => {
    stopSpeaking();
    setCurrentGuidance(null);
  }, []);

  const addContact = useCallback(async (contact: Omit<Contact, "id">) => {
    const newContact: Contact = {
      ...contact,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
    };
    setContacts((prev) => {
      const updated = [...prev, newContact];
      saveContacts(updated);
      return updated;
    });
  }, []);

  const removeContact = useCallback(async (id: string) => {
    setContacts((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      saveContacts(updated);
      return updated;
    });
  }, []);

  const sendEmergencyAlert = useCallback(async () => {
    if (contacts.length === 0) {
      Alert.alert(
        "No Contacts",
        "Please add emergency contacts in the Contacts tab first.",
      );
      return;
    }

    let locationText = "Location unavailable";
    try {
      if (Platform.OS !== "web") {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          });
          locationText = `https://maps.google.com/?q=${loc.coords.latitude},${loc.coords.longitude}`;
        }
      } else {
        locationText = await new Promise<string>((resolve) => {
          navigator.geolocation?.getCurrentPosition(
            (pos) =>
              resolve(
                `https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}`,
              ),
            () => resolve("Location unavailable"),
          );
        });
      }
    } catch {}

    const message = `EMERGENCY ALERT from Citizen Shield: I am in a law enforcement encounter and may need help. My location: ${locationText}. Please check on me immediately.`;
    const phones = contacts.map((c) => c.phone);

    try {
      const isAvailable = await SMS.isAvailableAsync();
      if (isAvailable) {
        await SMS.sendSMSAsync(phones, message);
      } else {
        const smsUrl = `sms:${phones[0]}${Platform.OS === "ios" ? "&" : "?"}body=${encodeURIComponent(message)}`;
        await Linking.openURL(smsUrl);
      }
      sendEmergencyNotification();
    } catch {
      Alert.alert("Alert Sent", "Emergency message prepared. Please send it manually.");
    }
  }, [contacts]);

  const removeSession = useCallback(async (id: string) => {
    await deleteSessionStorage(id);
    setSavedSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const removeAllSessions = useCallback(async () => {
    await deleteAllSessionsStorage();
    setSavedSessions([]);
  }, []);

  const refreshSessions = useCallback(async () => {
    const sessions = await getSessions();
    setSavedSessions(sessions);
  }, []);

  const createDemoStopSession = useCallback(async (): Promise<SavedSession> => {
    const startedAt = new Date(Date.now() - 146000);
    const demoScenarios = [
      { scenario: findScenario("t2"), heard: "Do you know why I stopped you?" },
      { scenario: findScenario("t3"), heard: "Step out of the car for me." },
      { scenario: findScenario("t4"), heard: "Can I search your car?" },
      { scenario: findScenario("r1"), heard: "Stop recording and put that phone away." },
    ];

    const session: SavedSession = {
      id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      startedAt: startedAt.toISOString(),
      duration: 146,
      transcript: [
        "Officer: Do you know why I stopped you?",
        "Driver: I prefer not to answer questions without a lawyer present.",
        "Officer: Step out of the car for me.",
        "Driver: I will step out. I do not consent to any searches.",
        "Officer: Can I search your car?",
        "Driver: I do not consent to a search.",
        "Officer: Stop recording and put that phone away.",
        "Driver: I am recording from a safe distance and I am not interfering.",
      ].join("\n"),
      stopType: "traffic",
      jurisdiction,
      incidentDetails: {
        location: "Demo: Main St and 2nd Ave",
        agency: "Demo Police Department",
        citationNumber: "DEMO-TRAFFIC-001",
        witnesses: "Demo witness noted on sidewalk",
        notes:
          "Demo session for testing. User stayed calm, complied with lawful orders, did not consent to searches, and preserved the recording.",
        updatedAt: new Date().toISOString(),
      },
      phrasesDetected: demoScenarios.map(({ scenario, heard }, index) => ({
        id: `demo-phrase-${Date.now()}-${index}`,
        timestamp: new Date(startedAt.getTime() + index * 28000).toISOString(),
        phrase: heard,
        guidance: getScenarioCopy(scenario, coachingLanguage).guidance,
      })),
      recordingUri: null,
      analysis: null,
    };

    const analysis = await analyzeSession(session);
    const analyzedSession = { ...session, analysis };
    await saveSession(analyzedSession);
    setSavedSessions((prev) => [analyzedSession, ...prev.filter((item) => item.id !== analyzedSession.id)]);
    return analyzedSession;
  }, [jurisdiction, coachingLanguage]);

  return (
    <AppContext.Provider
      value={{
        isActive,
        isRecording,
        currentGuidance,
        sessionLog,
        contacts,
        recordingDuration,
        recordingUri,
        ttsEnabled,
        savedSessions,
        liveTranscript,
        jurisdiction,
        coachingLanguage,
        setLiveTranscript,
        setJurisdiction,
        setCoachingLanguage,
        createDemoStopSession,
        toggleTTS,
        toggleActive,
        selectGuidance,
        clearGuidance,
        addContact,
        removeContact,
        sendEmergencyAlert,
        removeSession,
        removeAllSessions,
        refreshSessions,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
