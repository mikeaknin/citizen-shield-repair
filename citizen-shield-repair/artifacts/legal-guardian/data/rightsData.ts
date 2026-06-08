export type StateRights = {
  name: string;
  code: string;
  stopAndIdentify: boolean;
  recordingLaw: "one-party" | "two-party";
  keyRights: string[];
  vehicleStop: string;
  atHome: string;
  recordingNote: string;
};

export const stateRights: StateRights[] = [
  {
    name: "Alabama",
    code: "AL",
    stopAndIdentify: false,
    recordingLaw: "one-party",
    keyRights: [
      "You are not required to identify yourself if not driving.",
      "You may refuse consent to search.",
      "You have the right to remain silent.",
    ],
    vehicleStop: "Must provide license, registration, and proof of insurance.",
    atHome: "Police need a warrant to enter your home without consent.",
    recordingNote:
      "One-party consent state. You may record police in public.",
  },
  {
    name: "Alaska",
    code: "AK",
    stopAndIdentify: false,
    recordingLaw: "one-party",
    keyRights: [
      "No stop-and-identify law.",
      "Right to remain silent.",
      "Must provide ID if driving.",
    ],
    vehicleStop: "Must provide license and registration while driving.",
    atHome: "Warrant required for home entry.",
    recordingNote: "One-party consent. Recording police in public is allowed.",
  },
  {
    name: "Arizona",
    code: "AZ",
    stopAndIdentify: true,
    recordingLaw: "one-party",
    keyRights: [
      "Must state your name if detained.",
      "You do not have to show a physical ID.",
      "You may refuse consent to search.",
    ],
    vehicleStop: "Must provide license, registration, and insurance.",
    atHome: "Warrant required for entry without consent.",
    recordingNote: "One-party consent. Recording police in public is allowed.",
  },
  {
    name: "California",
    code: "CA",
    stopAndIdentify: false,
    recordingLaw: "two-party",
    keyRights: [
      "No stop-and-identify law.",
      "Two-party consent for recorded conversations.",
      "Recording police in public is a protected right.",
      "You may refuse search consent.",
    ],
    vehicleStop: "Must provide license, registration, and insurance.",
    atHome: "Warrant required. Very strong 4th Amendment protections.",
    recordingNote:
      "Two-party consent for private conversations, but recording police in public is protected.",
  },
  {
    name: "Colorado",
    code: "CO",
    stopAndIdentify: true,
    recordingLaw: "one-party",
    keyRights: [
      "Must identify yourself if lawfully stopped.",
      "Providing name and address is required.",
      "You may refuse search without a warrant.",
    ],
    vehicleStop: "Must provide license, registration, and insurance.",
    atHome: "Warrant required for entry.",
    recordingNote: "One-party consent. You may record police in public.",
  },
  {
    name: "Connecticut",
    code: "CT",
    stopAndIdentify: false,
    recordingLaw: "two-party",
    keyRights: [
      "No stop-and-identify law.",
      "Two-party consent state.",
      "Right to remain silent.",
    ],
    vehicleStop: "Must provide license and registration.",
    atHome: "Warrant required.",
    recordingNote:
      "Two-party consent for private recordings, but courts have protected recording of police in public.",
  },
  {
    name: "Florida",
    code: "FL",
    stopAndIdentify: true,
    recordingLaw: "two-party",
    keyRights: [
      "Must identify yourself if lawfully detained.",
      "Two-party consent state.",
      "Recording police in public is generally protected.",
    ],
    vehicleStop: "Must provide license, registration, and insurance.",
    atHome: "Warrant required.",
    recordingNote:
      "Two-party consent for private conversations. Recording police publicly is protected.",
  },
  {
    name: "Georgia",
    code: "GA",
    stopAndIdentify: true,
    recordingLaw: "one-party",
    keyRights: [
      "Must provide name if lawfully stopped.",
      "One-party consent recording.",
      "Right to refuse search.",
    ],
    vehicleStop: "Must provide license and registration.",
    atHome: "Warrant required.",
    recordingNote: "One-party consent. Recording police in public is allowed.",
  },
  {
    name: "Illinois",
    code: "IL",
    stopAndIdentify: true,
    recordingLaw: "two-party",
    keyRights: [
      "Must identify yourself if lawfully stopped.",
      "Two-party consent state.",
      "Right to record police in public spaces.",
    ],
    vehicleStop: "Must provide license, registration, and insurance.",
    atHome: "Warrant required.",
    recordingNote:
      "Two-party consent law, but Illinois courts have protected recording of police in public.",
  },
  {
    name: "Maryland",
    code: "MD",
    stopAndIdentify: false,
    recordingLaw: "two-party",
    keyRights: [
      "No stop-and-identify law.",
      "Two-party consent required for recordings.",
      "Recording police in public is protected.",
    ],
    vehicleStop: "Must provide license and registration.",
    atHome: "Warrant required.",
    recordingNote:
      "Two-party consent, but Maryland courts protect recording of police in public.",
  },
  {
    name: "Massachusetts",
    code: "MA",
    stopAndIdentify: false,
    recordingLaw: "two-party",
    keyRights: [
      "No stop-and-identify law.",
      "Two-party consent state.",
      "Right to film police in public.",
    ],
    vehicleStop: "Must provide license and registration.",
    atHome: "Warrant required.",
    recordingNote:
      "Two-party consent for private recordings. Filming police in public is protected.",
  },
  {
    name: "Michigan",
    code: "MI",
    stopAndIdentify: false,
    recordingLaw: "two-party",
    keyRights: [
      "No stop-and-identify law.",
      "Two-party consent required.",
      "Right to remain silent.",
    ],
    vehicleStop: "Must provide license and registration.",
    atHome: "Warrant required.",
    recordingNote:
      "Two-party consent, but recording police in public is generally protected.",
  },
  {
    name: "New York",
    code: "NY",
    stopAndIdentify: true,
    recordingLaw: "one-party",
    keyRights: [
      "Must provide name if detained.",
      "One-party consent.",
      "Right to record police in public spaces.",
    ],
    vehicleStop: "Must provide license, registration, and insurance.",
    atHome: "Warrant required.",
    recordingNote:
      "One-party consent. Recording police in public is a protected right.",
  },
  {
    name: "Pennsylvania",
    code: "PA",
    stopAndIdentify: false,
    recordingLaw: "two-party",
    keyRights: [
      "No stop-and-identify law.",
      "Two-party consent state.",
      "Recording police in public is protected.",
    ],
    vehicleStop: "Must provide license and registration.",
    atHome: "Warrant required.",
    recordingNote:
      "Two-party consent for private conversations. Recording police in public spaces is protected.",
  },
  {
    name: "Texas",
    code: "TX",
    stopAndIdentify: true,
    recordingLaw: "one-party",
    keyRights: [
      "Must provide name, residence, and date of birth if lawfully detained.",
      "One-party consent.",
      "Right to record police in public.",
    ],
    vehicleStop: "Must provide license, registration, and insurance.",
    atHome: "Warrant required for entry.",
    recordingNote:
      "One-party consent. Recording police in public is allowed and protected.",
  },
  {
    name: "Virginia",
    code: "VA",
    stopAndIdentify: false,
    recordingLaw: "one-party",
    keyRights: [
      "No stop-and-identify law.",
      "One-party consent.",
      "Right to remain silent.",
    ],
    vehicleStop: "Must provide license and registration.",
    atHome: "Warrant required.",
    recordingNote: "One-party consent. Recording police in public is allowed.",
  },
  {
    name: "Washington",
    code: "WA",
    stopAndIdentify: true,
    recordingLaw: "two-party",
    keyRights: [
      "Must identify yourself if detained.",
      "Two-party consent required.",
      "Recording police in public is protected.",
    ],
    vehicleStop: "Must provide license and registration.",
    atHome: "Warrant required.",
    recordingNote:
      "Two-party consent, but recording police in public spaces is protected.",
  },
  {
    name: "Nevada",
    code: "NV",
    stopAndIdentify: true,
    recordingLaw: "one-party",
    keyRights: [
      "Must identify yourself if lawfully stopped.",
      "One-party consent.",
      "Right to refuse search.",
    ],
    vehicleStop: "Must provide license and registration.",
    atHome: "Warrant required.",
    recordingNote: "One-party consent. Recording police in public is allowed.",
  },
  {
    name: "Ohio",
    code: "OH",
    stopAndIdentify: true,
    recordingLaw: "one-party",
    keyRights: [
      "Must identify yourself and provide ID if driving.",
      "One-party consent.",
      "Right to remain silent.",
    ],
    vehicleStop: "Must provide license and registration.",
    atHome: "Warrant required.",
    recordingNote: "One-party consent. Recording police in public is allowed.",
  },
  {
    name: "Oregon",
    code: "OR",
    stopAndIdentify: false,
    recordingLaw: "two-party",
    keyRights: [
      "No stop-and-identify law.",
      "Two-party consent required.",
      "Recording police in public is generally protected.",
    ],
    vehicleStop: "Must provide license and registration.",
    atHome: "Warrant required.",
    recordingNote:
      "Two-party consent for private conversations. Recording police in public is generally protected.",
  },
];

export const getStateByCode = (code: string): StateRights | undefined =>
  stateRights.find((s) => s.code === code);

export const getStateByJurisdiction = (jurisdiction: string): StateRights | undefined => {
  const normalized = jurisdiction.trim().toLowerCase();
  return stateRights.find(
    (s) => s.code.toLowerCase() === normalized || s.name.toLowerCase() === normalized,
  );
};

export function getLiveJurisdictionNote(jurisdiction: string, scenarioId: string): string {
  const state = getStateByJurisdiction(jurisdiction);
  if (!state) {
    return "General U.S. note: laws vary by state. Stay calm, follow lawful orders, and preserve details for later review.";
  }

  if (scenarioId.startsWith("r")) {
    return `${state.name} note: ${state.recordingNote} Do not interfere with officers.`;
  }

  if (scenarioId.startsWith("h")) {
    return `${state.name} note: ${state.atHome} Ask to see any warrant and stay calm.`;
  }

  if (scenarioId === "f2") {
    return state.stopAndIdentify
      ? `${state.name} note: this state may require identifying yourself when lawfully detained. You can still calmly invoke silence for other questions.`
      : `${state.name} note: this data lists no stop-and-identify law. Ask if you are detained and avoid arguing.`;
  }

  if (scenarioId.startsWith("t")) {
    return `${state.name} note: ${state.vehicleStop} You can still calmly decline unrelated questions.`;
  }

  if (scenarioId === "f4") {
    return `${state.name} note: you may refuse search consent. Do not physically interfere if officers proceed.`;
  }

  return `${state.name} note: ${state.keyRights[0]} This is legal information, not legal advice.`;
}

export const allStateCodes = stateRights
  .map((s) => ({ label: s.name, value: s.code }))
  .sort((a, b) => a.label.localeCompare(b.label));
