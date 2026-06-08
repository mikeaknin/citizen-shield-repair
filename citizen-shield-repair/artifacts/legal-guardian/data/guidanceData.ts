export type Scenario = {
  id: string;
  policePhrase: string;
  guidance: string;
  canSay: string[];
  legalBasis: string;
  severity: "info" | "caution" | "important";
};

export type CoachingLanguage = "en" | "es";

export type ScenarioCopy = {
  policePhrase: string;
  guidance: string;
  canSay: string[];
  canSayLabel: string;
  legalBasis: string;
};

export type ScenarioCategory = {
  id: string;
  title: string;
  icon: string;
  scenarios: Scenario[];
};

export const scenarioCategories: ScenarioCategory[] = [
  {
    id: "traffic",
    title: "Traffic Stop",
    icon: "truck",
    scenarios: [
      {
        id: "t1",
        policePhrase: "License & registration",
        guidance:
          "You are legally required to provide your driver's license, registration, and proof of insurance during a traffic stop. You do NOT have to answer other questions.",
        canSay: [
          "Here is my license and registration.",
          "Am I free to go after providing these?",
        ],
        legalBasis: "Traffic laws vary by state, but ID is generally required.",
        severity: "info",
      },
      {
        id: "t2",
        policePhrase: "Do you know why I stopped you?",
        guidance:
          "You have the right to remain silent. Answering this question could be used as an admission. You can politely decline.",
        canSay: [
          "I prefer not to answer questions without a lawyer present.",
          "Am I being detained or am I free to go?",
        ],
        legalBasis: "5th Amendment – Right Against Self-Incrimination",
        severity: "caution",
      },
      {
        id: "t3",
        policePhrase: "Step out of the car",
        guidance:
          "Officers can legally order you out of a vehicle during a stop (Pennsylvania v. Mimms). You must comply, but you can ask why and note you do not consent to searches.",
        canSay: [
          "I will step out. I do not consent to any searches.",
          "Why am I being asked to step out?",
        ],
        legalBasis: "Pennsylvania v. Mimms (1977)",
        severity: "important",
      },
      {
        id: "t4",
        policePhrase: "Can I search your car?",
        guidance:
          "You have the right to refuse a vehicle search if police do not have a warrant or probable cause. Saying no cannot be used against you.",
        canSay: [
          "I do not consent to a search.",
          "Do you have a warrant?",
          "I will not answer questions without a lawyer.",
        ],
        legalBasis: "4th Amendment – Protection Against Unreasonable Searches",
        severity: "important",
      },
      {
        id: "t5",
        policePhrase: "Have you been drinking?",
        guidance:
          "You have the right to remain silent. You are required to take a breathalyzer in most states (implied consent laws) but NOT a field sobriety test.",
        canSay: [
          "I prefer not to answer questions without a lawyer.",
          "I invoke my right to remain silent.",
        ],
        legalBasis: "5th Amendment + State Implied Consent Laws",
        severity: "caution",
      },
    ],
  },
  {
    id: "foot",
    title: "On the Street",
    icon: "user",
    scenarios: [
      {
        id: "f1",
        policePhrase: "Stop – can I talk to you?",
        guidance:
          "In most states you are free to walk away if you are not being detained. Ask clearly if you are being detained. If not, you may leave.",
        canSay: [
          "Am I being detained or am I free to go?",
          "I do not wish to answer questions.",
        ],
        legalBasis: "Terry v. Ohio (1968) – Reasonable suspicion required",
        severity: "info",
      },
      {
        id: "f2",
        policePhrase: "What's your name / show ID",
        guidance:
          "About 24 states have 'Stop and Identify' laws requiring you to give your name. Check your state. You generally do NOT have to show a physical ID unless driving.",
        canSay: [
          "Am I legally required to provide ID in this state?",
          "I am invoking my right to remain silent.",
        ],
        legalBasis: "Hiibel v. Sixth Judicial District (2004) – State dependent",
        severity: "caution",
      },
      {
        id: "f3",
        policePhrase: "Where are you going? / What are you doing?",
        guidance:
          "You do not have to answer questions about your activities or destination. Politely decline and ask if you are being detained.",
        canSay: [
          "I prefer not to answer questions.",
          "Am I being detained?",
        ],
        legalBasis: "1st & 5th Amendment – Freedom of movement, right to silence",
        severity: "info",
      },
      {
        id: "f4",
        policePhrase: "Can I pat you down / search you?",
        guidance:
          "You can verbally refuse a pat down. Police need reasonable articulable suspicion for a Terry stop frisk. Say clearly: 'I do not consent to a search.'",
        canSay: [
          "I do not consent to a search.",
          "Do you have probable cause?",
        ],
        legalBasis: "4th Amendment + Terry v. Ohio (1968)",
        severity: "important",
      },
    ],
  },
  {
    id: "home",
    title: "At Your Door",
    icon: "home",
    scenarios: [
      {
        id: "h1",
        policePhrase: "Open the door / Police!",
        guidance:
          "You do NOT have to open the door unless officers have a warrant. Ask to see the warrant. You can speak through the closed door. Opening the door voluntarily may reduce your legal protections.",
        canSay: [
          "Do you have a warrant?",
          "Please slide the warrant under the door.",
          "I need to see the warrant before I open the door.",
        ],
        legalBasis: "4th Amendment – Home has highest protection",
        severity: "important",
      },
      {
        id: "h2",
        policePhrase: "We have a warrant",
        guidance:
          "If they have a valid warrant, you must let them in. Ask to see and read the warrant. Note what areas and items it covers. Officers can only search areas listed in the warrant.",
        canSay: [
          "I want to see the warrant.",
          "I do not consent to searches beyond the warrant's scope.",
          "I am invoking my right to remain silent.",
        ],
        legalBasis: "4th Amendment – Warrant must specify places/items",
        severity: "important",
      },
      {
        id: "h3",
        policePhrase: "Can we come in / talk?",
        guidance:
          "You have no obligation to let officers into your home without a warrant. Stepping outside and closing the door behind you can protect your home's privacy.",
        canSay: [
          "I do not consent to entry without a warrant.",
          "I am happy to speak with you outside.",
        ],
        legalBasis: "Payton v. New York (1980) – Home entry requires warrant",
        severity: "important",
      },
    ],
  },
  {
    id: "arrest",
    title: "Being Arrested",
    icon: "alert-circle",
    scenarios: [
      {
        id: "a1",
        policePhrase: "You're under arrest",
        guidance:
          "Do NOT resist, even if you believe the arrest is unlawful. Resistance can result in additional charges. Clearly state you are not resisting but do not consent. You have the right to an attorney.",
        canSay: [
          "I am not resisting.",
          "I am invoking my right to remain silent.",
          "I want a lawyer immediately.",
          "I do not consent to any searches.",
        ],
        legalBasis: "Miranda v. Arizona (1966) – Right to attorney, silence",
        severity: "important",
      },
      {
        id: "a2",
        policePhrase: "Do you want to tell your side?",
        guidance:
          "Do NOT try to explain yourself without a lawyer present. Anything you say can and will be used against you. Request a lawyer and stop talking.",
        canSay: [
          "I want a lawyer before I speak.",
          "I am invoking my right to remain silent.",
        ],
        legalBasis: "5th & 6th Amendment – Right to counsel",
        severity: "important",
      },
      {
        id: "a3",
        policePhrase: "We just want to ask a few questions",
        guidance:
          "Even after arrest, you do not have to answer questions. Politely and clearly invoke your right to silence and your right to an attorney. Then stop speaking.",
        canSay: [
          "I invoke my right to remain silent.",
          "I want a lawyer present before answering any questions.",
        ],
        legalBasis: "Berghuis v. Thompkins (2010) – Must invoke silence explicitly",
        severity: "important",
      },
    ],
  },
  {
    id: "recording",
    title: "Recording Police",
    icon: "video",
    scenarios: [
      {
        id: "r1",
        policePhrase: "Stop recording / put that away",
        guidance:
          "In most states, you have the right to record police in public as long as you do not interfere with their duties. Recording in public is generally protected under the 1st Amendment.",
        canSay: [
          "I am exercising my First Amendment right to record.",
          "I am not interfering with your duties.",
        ],
        legalBasis:
          "1st Amendment + Most federal circuits protect recording of police",
        severity: "caution",
      },
      {
        id: "r2",
        policePhrase: "Give me your phone",
        guidance:
          "Officers generally cannot demand your phone or view its contents without a warrant (Riley v. California). You can verbally object to handing it over.",
        canSay: [
          "I do not consent to you taking my phone.",
          "Do you have a warrant to search my device?",
        ],
        legalBasis: "Riley v. California (2014) – Phone search requires warrant",
        severity: "important",
      },
    ],
  },
];

export const getAllScenarios = (): Scenario[] =>
  scenarioCategories.flatMap((c) => c.scenarios);

const spanishScenarioCopy: Record<string, Omit<ScenarioCopy, "policePhrase" | "legalBasis">> = {
  t1: {
    guidance:
      "Durante una parada de tránsito, normalmente debes entregar tu licencia de conducir, registro y comprobante de seguro. No tienes que responder otras preguntas.",
    canSay: [
      "Aquí está mi licencia y registro.",
      "¿Puedo irme después de entregar estos documentos?",
    ],
    canSayLabel: "Puedes decir:",
  },
  t2: {
    guidance:
      "Tienes derecho a permanecer en silencio. Responder esta pregunta podría usarse como una admisión. Puedes negarte con calma.",
    canSay: [
      "Prefiero no responder preguntas sin un abogado presente.",
      "¿Estoy detenido o puedo irme?",
    ],
    canSayLabel: "Puedes decir:",
  },
  t3: {
    guidance:
      "Los oficiales pueden ordenarte salir del vehículo durante una parada. Debes obedecer con calma, pero puedes preguntar por qué y decir que no das consentimiento para registros.",
    canSay: [
      "Voy a salir. No doy consentimiento para ningún registro.",
      "¿Por qué me están pidiendo que salga?",
    ],
    canSayLabel: "Puedes decir:",
  },
  t4: {
    guidance:
      "Tienes derecho a negar consentimiento para registrar tu vehículo si la policía no tiene una orden judicial o causa probable. Di tu respuesta con calma.",
    canSay: [
      "No doy consentimiento para un registro.",
      "¿Tiene una orden judicial?",
      "No responderé preguntas sin un abogado.",
    ],
    canSayLabel: "Puedes decir:",
  },
  t5: {
    guidance:
      "Tienes derecho a permanecer en silencio. En muchos estados debes tomar una prueba de aliento por leyes de consentimiento implícito, pero las pruebas físicas de sobriedad pueden ser diferentes.",
    canSay: [
      "Prefiero no responder preguntas sin un abogado.",
      "Invoco mi derecho a permanecer en silencio.",
    ],
    canSayLabel: "Puedes decir:",
  },
  f1: {
    guidance:
      "En la mayoría de los estados puedes retirarte si no estás detenido. Pregunta claramente si estás detenido. Si no lo estás, puedes irte con calma.",
    canSay: [
      "¿Estoy detenido o puedo irme?",
      "No deseo responder preguntas.",
    ],
    canSayLabel: "Puedes decir:",
  },
  f2: {
    guidance:
      "Algunos estados tienen leyes de identificación que pueden exigir que des tu nombre. Por lo general, no tienes que mostrar una identificación física si no estás conduciendo.",
    canSay: [
      "¿Estoy legalmente obligado a dar identificación en este estado?",
      "Invoco mi derecho a permanecer en silencio.",
    ],
    canSayLabel: "Puedes decir:",
  },
  f3: {
    guidance:
      "No tienes que responder preguntas sobre tus actividades o destino. Puedes negarte cortésmente y preguntar si estás detenido.",
    canSay: [
      "Prefiero no responder preguntas.",
      "¿Estoy detenido?",
    ],
    canSayLabel: "Puedes decir:",
  },
  f4: {
    guidance:
      "Puedes negar verbalmente consentimiento a un cacheo o registro. La policía necesita una base legal para un cacheo. Di claramente que no das consentimiento.",
    canSay: [
      "No doy consentimiento para un registro.",
      "¿Tiene causa probable?",
    ],
    canSayLabel: "Puedes decir:",
  },
  h1: {
    guidance:
      "No tienes que abrir la puerta a menos que los oficiales tengan una orden judicial. Pide ver la orden. Puedes hablar a través de la puerta cerrada.",
    canSay: [
      "¿Tiene una orden judicial?",
      "Por favor pase la orden por debajo de la puerta.",
      "Necesito ver la orden antes de abrir la puerta.",
    ],
    canSayLabel: "Puedes decir:",
  },
  h2: {
    guidance:
      "Si tienen una orden válida, debes permitir la entrada. Pide verla y leerla. Observa qué lugares y objetos cubre. No respondas preguntas sin un abogado.",
    canSay: [
      "Quiero ver la orden judicial.",
      "No doy consentimiento para registros fuera del alcance de la orden.",
      "Invoco mi derecho a permanecer en silencio.",
    ],
    canSayLabel: "Puedes decir:",
  },
  h3: {
    guidance:
      "No tienes obligación de dejar entrar a los oficiales a tu casa sin una orden judicial. Salir y cerrar la puerta detrás de ti puede proteger la privacidad de tu hogar.",
    canSay: [
      "No doy consentimiento para entrar sin una orden judicial.",
      "Puedo hablar con usted afuera.",
    ],
    canSayLabel: "Puedes decir:",
  },
  a1: {
    guidance:
      "No resistas físicamente, aunque creas que el arresto es injusto. Resistir puede causar cargos adicionales. Di claramente que no estás resistiendo y que quieres un abogado.",
    canSay: [
      "No estoy resistiendo.",
      "Invoco mi derecho a permanecer en silencio.",
      "Quiero un abogado de inmediato.",
      "No doy consentimiento para ningún registro.",
    ],
    canSayLabel: "Puedes decir:",
  },
  a2: {
    guidance:
      "No intentes explicar tu versión sin un abogado presente. Lo que digas puede usarse en tu contra. Pide un abogado y deja de hablar.",
    canSay: [
      "Quiero un abogado antes de hablar.",
      "Invoco mi derecho a permanecer en silencio.",
    ],
    canSayLabel: "Puedes decir:",
  },
  a3: {
    guidance:
      "Aun después de un arresto, no tienes que responder preguntas. Invoca claramente tu derecho a permanecer en silencio y tu derecho a un abogado. Luego deja de hablar.",
    canSay: [
      "Invoco mi derecho a permanecer en silencio.",
      "Quiero un abogado presente antes de responder preguntas.",
    ],
    canSayLabel: "Puedes decir:",
  },
  r1: {
    guidance:
      "En la mayoría de los estados tienes derecho a grabar a la policía en público, siempre que no interfieras con sus funciones. Mantén distancia y calma.",
    canSay: [
      "Estoy ejerciendo mi derecho de la Primera Enmienda a grabar.",
      "No estoy interfiriendo con sus funciones.",
    ],
    canSayLabel: "Puedes decir:",
  },
  r2: {
    guidance:
      "Por lo general, los oficiales no pueden exigir revisar el contenido de tu teléfono sin una orden judicial. Puedes objetar verbalmente con calma.",
    canSay: [
      "No doy consentimiento para que tome mi teléfono.",
      "¿Tiene una orden judicial para revisar mi dispositivo?",
    ],
    canSayLabel: "Puedes decir:",
  },
};

export function getScenarioCopy(scenario: Scenario, language: CoachingLanguage): ScenarioCopy {
  if (language === "es") {
    const translated = spanishScenarioCopy[scenario.id];
    if (translated) {
      return {
        policePhrase: scenario.policePhrase,
        guidance: translated.guidance,
        canSay: translated.canSay,
        canSayLabel: translated.canSayLabel,
        legalBasis: scenario.legalBasis,
      };
    }
  }

  return {
    policePhrase: scenario.policePhrase,
    guidance: scenario.guidance,
    canSay: scenario.canSay,
    canSayLabel: "You can say:",
    legalBasis: scenario.legalBasis,
  };
}
