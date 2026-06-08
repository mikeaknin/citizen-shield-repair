export type SafetyLevel = "low" | "watch" | "elevated";

export type SafetyFactor = {
  id: string;
  label: string;
  score: number;
  detail: string;
};

export type RatingSignal = {
  id: string;
  label: string;
  weight: number;
  source: string;
  detail: string;
};

export type FanZoneEvent = {
  date: string;
  label: string;
  matches: string[];
  crowdNote: string;
};

export type StreetSegment = {
  id: string;
  street: string;
  crossStreets: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
  context: "bar spillover" | "apartment overflow" | "quiet residential" | "commercial edge" | "beach access";
  score: number;
  confidence: "high" | "medium" | "low";
  breakInRisk: "lower" | "moderate" | "higher";
  why: string;
  goNoGo: string;
};

export type ParkingZone = {
  id: string;
  name: string;
  area: string;
  streetType: "commercial" | "beach" | "apartment" | "residential";
  latitude: number;
  longitude: number;
  distance: string;
  score: number;
  level: SafetyLevel;
  summary: string;
  bestFor: string;
  cautions: string[];
  factors: SafetyFactor[];
  patrolNote: string;
  cameraNote: string;
  lightingNote: string;
};

export const safetyLevelCopy: Record<SafetyLevel, { label: string; tone: string }> = {
  low: { label: "Safer bet", tone: "Good lighting and activity" },
  watch: { label: "Use judgment", tone: "Mixed conditions nearby" },
  elevated: { label: "Park elsewhere", tone: "Higher friction after dark" },
};

export const ratingSignals: RatingSignal[] = [
  {
    id: "vehicle-incidents",
    label: "Vehicle break-in and theft history",
    weight: 30,
    source: "LAPD / LA Open Data crime incidents",
    detail: "Counts theft from vehicle, burglary from vehicle, vandalism, and robbery near the curb, decayed by recency.",
  },
  {
    id: "calls",
    label: "Police and 311 call pressure",
    weight: 16,
    source: "Calls for service, 311, nuisance reports",
    detail: "Flags recent disorder, lighting outage, illegal dumping, encampment, and suspicious activity patterns.",
  },
  {
    id: "lighting",
    label: "Lighting and outage status",
    weight: 18,
    source: "Streetlight assets, 311 outage reports, sunset time",
    detail: "Scores whether the curb has working streetlights at the exact time someone plans to return.",
  },
  {
    id: "eyes",
    label: "Natural surveillance",
    weight: 14,
    source: "Places, apartments, storefronts, venue hours",
    detail: "Rewards open businesses, apartment entrances, windows facing the street, and steady pedestrian flow.",
  },
  {
    id: "curb",
    label: "Parking-rule clarity",
    weight: 12,
    source: "LADOT curb/sign data, meters, user sign photo",
    detail: "Checks permit zones, tow windows, street sweeping, meters, and whether sign text is confusing.",
  },
  {
    id: "route",
    label: "Walk-back route",
    weight: 10,
    source: "Map network, active frontage, transit, event exits",
    detail: "Scores the return walk from watch party, bar, beach, or stadium shuttle to the parked car.",
  },
];

export const fanZoneEvents: FanZoneEvent[] = [
  {
    date: "Friday, July 10",
    label: "Opening fan-zone day",
    matches: ["12:00 PM quarter-final broadcast"],
    crowdNote: "Lunch arrival, beach traffic, vendors, beverage gardens, music, and evening after-party pressure.",
  },
  {
    date: "Saturday, July 11",
    label: "Peak fan-zone day",
    matches: ["2:00 PM quarter-final broadcast", "6:00 PM quarter-final broadcast"],
    crowdNote: "All-day parking pressure with the highest risk around late arrivals, evening returns, and after-party departures.",
  },
];


export const parkingZones: ParkingZone[] = [
  {
    id: "abbot-kinney",
    name: "Abbot Kinney",
    area: "Between Venice Blvd and Westminster",
    streetType: "commercial",
    latitude: 33.9893,
    longitude: -118.4646,
    distance: "0.4 mi",
    score: 82,
    level: "low",
    summary: "The strongest Venice starter zone: more foot traffic, storefront lighting, and easier exit routes.",
    bestFor: "World Cup watch parties, dinner, short visits, early evening parking",
    patrolNote: "Regular LAPD and parking enforcement visibility near commercial blocks.",
    cameraNote: "Business cameras are common on storefronts, especially near restaurants.",
    lightingNote: "Good lighting on main blocks; side streets vary after 10 PM.",
    cautions: ["Watch meter limits", "Avoid isolated side streets after closing", "Check tow-away signs before events"],
    factors: [
      { id: "incidents", label: "Recent incident pressure", score: 74, detail: "Lower than the beach lots in this prototype model." },
      { id: "lighting", label: "Lighting", score: 86, detail: "Storefront and restaurant spillover creates better visibility." },
      { id: "presence", label: "Public presence", score: 88, detail: "Steady foot traffic during World Cup evenings." },
      { id: "cameras", label: "Camera coverage", score: 79, detail: "Private business cameras are likely on main stretches." },
    ],
  },
  {
    id: "windward",
    name: "Windward Circle",
    area: "Boardwalk gateway and beach access",
    streetType: "beach",
    latitude: 33.9872,
    longitude: -118.4729,
    distance: "0.7 mi",
    score: 68,
    level: "watch",
    summary: "Convenient, active, and visible, but more chaotic when fans spill from bars, beach lots, and rideshare zones.",
    bestFor: "Daytime beach access, public lots before sunset, quick fan meetups",
    patrolNote: "More visible city presence during busy beach periods.",
    cameraNote: "Some public-facing cameras and many storefront cameras, but coverage is uneven.",
    lightingNote: "Main approaches are lit; alleys and side parking pockets drop off quickly.",
    cautions: ["Expect crowd spillover", "Prefer paid lots over isolated street pockets", "Do not leave bags visible"],
    factors: [
      { id: "incidents", label: "Recent incident pressure", score: 58, detail: "Higher volume zone with more nuisance reports." },
      { id: "lighting", label: "Lighting", score: 70, detail: "Good on the main walk, weaker on side streets." },
      { id: "presence", label: "Public presence", score: 84, detail: "Lots of eyes during peak hours." },
      { id: "cameras", label: "Camera coverage", score: 62, detail: "Patchy around parking approaches." },
    ],
  },
  {
    id: "rose-main",
    name: "Rose and Main",
    area: "North Venice edge toward Santa Monica",
    streetType: "commercial",
    latitude: 33.9962,
    longitude: -118.4762,
    distance: "1.1 mi",
    score: 76,
    level: "low",
    summary: "A practical World Cup overflow fallback with better commercial lighting and easier northbound exits.",
    bestFor: "World Cup overflow, dinner parking, people walking north after watch parties",
    patrolNote: "Moderate enforcement presence around business corridors.",
    cameraNote: "Useful storefront coverage on Main; residential streets are less covered.",
    lightingNote: "Main Street is reliable; choose corners over mid-block residential parking.",
    cautions: ["Mind permit streets", "Longer walk to central Venice", "Traffic backs up near beach routes"],
    factors: [
      { id: "incidents", label: "Recent incident pressure", score: 72, detail: "Moderate but steadier than beach-adjacent pockets." },
      { id: "lighting", label: "Lighting", score: 81, detail: "Commercial corridor lighting helps." },
      { id: "presence", label: "Public presence", score: 77, detail: "Consistent restaurant and bar traffic." },
      { id: "cameras", label: "Camera coverage", score: 73, detail: "Main Street businesses improve coverage." },
    ],
  },
  {
    id: "canals",
    name: "Venice Canals",
    area: "Dell and canal walk streets",
    streetType: "residential",
    latitude: 33.9835,
    longitude: -118.4666,
    distance: "0.9 mi",
    score: 54,
    level: "elevated",
    summary: "Scenic but not the first choice when World Cup crowds push unfamiliar drivers into residential pockets late.",
    bestFor: "Daylight walks, short residential visits, known destinations",
    patrolNote: "Lower visible patrol presence on quiet residential streets.",
    cameraNote: "Mostly private residential cameras with no predictable coverage.",
    lightingNote: "Atmospheric lighting, but visibility can feel inconsistent.",
    cautions: ["Avoid long walks alone late", "Permit rules change block by block", "Use busier approach streets"],
    factors: [
      { id: "incidents", label: "Recent incident pressure", score: 57, detail: "Not highest volume, but quieter streets reduce natural surveillance." },
      { id: "lighting", label: "Lighting", score: 49, detail: "Pretty does not always mean visible." },
      { id: "presence", label: "Public presence", score: 42, detail: "Less foot traffic after dinner hours." },
      { id: "cameras", label: "Camera coverage", score: 59, detail: "Mostly private and inconsistent." },
    ],
  },
  {
    id: "oakwood-apartments",
    name: "Oakwood Apartments",
    area: "Apartment streets east of Lincoln",
    streetType: "apartment",
    latitude: 33.996,
    longitude: -118.4593,
    distance: "0.8 mi",
    score: 61,
    level: "watch",
    summary: "A likely World Cup overflow target. Apartment blocks need a different read: signs, lighting, resident windows, and whether the car looks like a target.",
    bestFor: "World Cup overflow, short visits, parking when commercial blocks are full",
    patrolNote: "Less visible enforcement than main corridors; permit and street sweeping rules matter.",
    cameraNote: "Some doorbell and apartment cameras, but coverage is private and unpredictable.",
    lightingNote: "Corners and building entrances are better than dark mid-block spots.",
    cautions: ["Read every permit sign", "Avoid leaving the car on a very quiet block late", "Do not unload bags after parking"],
    factors: [
      { id: "incidents", label: "Vehicle break-in pressure", score: 55, detail: "Apartment overflow streets can attract opportunistic theft when cars look unattended." },
      { id: "lighting", label: "Lighting", score: 63, detail: "Choose building entrances, corners, and brighter curb segments." },
      { id: "presence", label: "Resident eyes", score: 67, detail: "Windows and foot traffic help, but late-night quiet drops confidence." },
      { id: "permits", label: "Permit and tow clarity", score: 58, detail: "Restrictions change quickly across residential blocks." },
    ],
  },
  {
    id: "lincoln-side-streets",
    name: "Lincoln Side Streets",
    area: "Mixed apartments behind commercial blocks",
    streetType: "apartment",
    latitude: 33.9918,
    longitude: -118.4517,
    distance: "0.6 mi",
    score: 66,
    level: "watch",
    summary: "Often the realistic place people actually find event parking. Better near active corners, worse on dark stretches behind buildings.",
    bestFor: "Overflow parking when main streets and public lots are packed",
    patrolNote: "Traffic and parking enforcement are more likely near Lincoln than deep residential pockets.",
    cameraNote: "Doorbell cameras, apartment entries, and small businesses may cover some curb segments.",
    lightingNote: "Mixed lighting; favor spots with direct streetlights and visible entrances.",
    cautions: ["Avoid isolated rear-lot edges", "Check street sweeping", "Walk the route before committing late at night"],
    factors: [
      { id: "incidents", label: "Vehicle break-in pressure", score: 60, detail: "Mixed-use overflow parking has moderate theft risk." },
      { id: "lighting", label: "Lighting", score: 66, detail: "Good near Lincoln, inconsistent deeper into side streets." },
      { id: "presence", label: "Resident eyes", score: 72, detail: "Apartment windows and active corners improve natural surveillance." },
      { id: "permits", label: "Permit and tow clarity", score: 57, detail: "Rules can change by block and time of day." },
    ],
  },
  {
    id: "east-venice-apartments",
    name: "East Venice Apartments",
    area: "Alberta, Penmar, Walgrove, and side streets",
    streetType: "apartment",
    latitude: 33.999,
    longitude: -118.4487,
    distance: "1.5 mi",
    score: 64,
    level: "watch",
    summary: "A real-life parking reservoir when Venice is packed. Safer-looking blocks can be mixed with dark stretches, permit rules, and quiet curb segments.",
    bestFor: "World Cup overflow near apartments, friend visits, longer walks from crowded corridors",
    patrolNote: "Lower visible patrol presence than major commercial streets; more dependent on block conditions.",
    cameraNote: "Apartment entrances, doorbells, and resident cameras may help, but coverage is private and uneven.",
    lightingNote: "Choose bright curb segments near entrances, corners, or active buildings.",
    cautions: ["Check permit and street sweeping signs twice", "Avoid blocks with very low visibility", "Leave the car looking completely empty"],
    factors: [
      { id: "incidents", label: "Vehicle break-in pressure", score: 59, detail: "Apartment-heavy overflow streets need real incident pulls before confidence can be high." },
      { id: "lighting", label: "Lighting", score: 67, detail: "Lighting can be fine block by block, but dark pockets matter." },
      { id: "presence", label: "Resident eyes", score: 72, detail: "Apartment windows and entrances can create useful natural surveillance." },
      { id: "permits", label: "Permit and tow clarity", score: 57, detail: "Residential rules are a major source of risk here." },
    ],
  },
];

export const streetSegments: StreetSegment[] = [
  {
    id: "pacific-windward-market",
    street: "Pacific Ave",
    crossStreets: "Windward to Market",
    neighborhood: "Central Venice",
    latitude: 33.9878,
    longitude: -118.4713,
    context: "bar spillover",
    score: 70,
    confidence: "medium",
    breakInRisk: "moderate",
    why: "Strong activity and lighting, but World Cup crowds increase visible valuables and opportunistic theft.",
    goNoGo: "Park only if nothing is visible and the return route stays busy.",
  },
  {
    id: "lincoln-palms-venice",
    street: "Lincoln Blvd side streets",
    crossStreets: "Palms to Venice",
    neighborhood: "East of Lincoln",
    latitude: 33.9918,
    longitude: -118.4517,
    context: "apartment overflow",
    score: 66,
    confidence: "medium",
    breakInRisk: "moderate",
    why: "Realistic overflow parking with apartment windows and some business edges, but signs and lighting vary block by block.",
    goNoGo: "Use brighter corners and avoid rear-lot edges.",
  },
  {
    id: "oakwood-brooks-electric",
    street: "Oakwood apartment blocks",
    crossStreets: "Brooks to Electric",
    neighborhood: "Oakwood",
    latitude: 33.9953,
    longitude: -118.4614,
    context: "apartment overflow",
    score: 61,
    confidence: "low",
    breakInRisk: "moderate",
    why: "Apartment density can add resident eyes, but data confidence drops when private cameras and exact incidents are unknown.",
    goNoGo: "Good for short parking if signs are clear and the car looks empty.",
  },
  {
    id: "canals-dell-court",
    street: "Dell Ave",
    crossStreets: "Canal courts",
    neighborhood: "Venice Canals",
    latitude: 33.9835,
    longitude: -118.4666,
    context: "quiet residential",
    score: 52,
    confidence: "medium",
    breakInRisk: "higher",
    why: "Quiet residential feel and weaker late-night visibility make the walk-away anxiety worse.",
    goNoGo: "Skip late at night unless you know the destination and return route.",
  },
  {
    id: "main-rose-ashland",
    street: "Main Street",
    crossStreets: "Rose to Ashland",
    neighborhood: "North Venice",
    latitude: 33.9962,
    longitude: -118.4762,
    context: "commercial edge",
    score: 77,
    confidence: "high",
    breakInRisk: "lower",
    why: "Commercial lighting, open businesses, and easier exits create a better event-parking profile.",
    goNoGo: "One of the better overflow corridors when Venice core is packed.",
  },
  {
    id: "speedway-beach",
    street: "Speedway",
    crossStreets: "Beach access blocks",
    neighborhood: "Beach edge",
    latitude: 33.9851,
    longitude: -118.4721,
    context: "beach access",
    score: 58,
    confidence: "medium",
    breakInRisk: "higher",
    why: "Close to beach activity but exposed to tourist parking, visible bags, and quick smash-and-grab opportunity.",
    goNoGo: "Prefer paid lots or busier commercial approaches after sunset.",
  },
  {
    id: "alberta-2000",
    street: "Alberta Ave",
    crossStreets: "Around 2000 Alberta",
    neighborhood: "East Venice apartments",
    latitude: 33.999,
    longitude: -118.4487,
    context: "apartment overflow",
    score: 65,
    confidence: "low",
    breakInRisk: "moderate",
    why: "This is exactly the type of street Safe Park needs to rate: apartment-adjacent, likely open parking, but safety depends on lighting, resident sightlines, signs, and recent vehicle incidents.",
    goNoGo: "Park near lit apartment entrances or corners; skip dark mid-block spaces and double-check permit rules.",
  },
  {
    id: "penmar-walgrove",
    street: "Penmar and Walgrove side streets",
    crossStreets: "East Venice residential grid",
    neighborhood: "East Venice",
    latitude: 34.0007,
    longitude: -118.4468,
    context: "quiet residential",
    score: 63,
    confidence: "low",
    breakInRisk: "moderate",
    why: "More open parking is possible here during events, but quieter residential blocks need stronger incident and lighting data before the app can be confident.",
    goNoGo: "Use only if the street is lit, signs are clear, and the return walk feels direct.",
  },
  {
    id: "venice-blvd-inland",
    street: "Venice Blvd inland blocks",
    crossStreets: "Lincoln toward Walgrove",
    neighborhood: "Inland Venice",
    latitude: 33.9901,
    longitude: -118.4506,
    context: "commercial edge",
    score: 69,
    confidence: "medium",
    breakInRisk: "moderate",
    why: "Commercial edges and traffic improve visibility, but event overflow can push cars onto mixed-use side streets.",
    goNoGo: "Better near active storefronts than quiet rear lots.",
  },
];

export const worldCupTips = [
  "Venice Beach is an official LA World Cup fan-zone stop, so assume beach-adjacent parking pressure starts early.",
  "July 10-11 brings live broadcasts, food, music, beverage gardens, family programming, and after-party crowds.",
  "Friday noon and Saturday 2 PM / 6 PM match windows need arrival-time-aware parking recommendations.",
  "Assume every decent block fills early near fan activations, watch parties, beach access, and bars.",
  "Favor commercial blocks with open businesses and clear walk paths before pushing into apartment streets.",
  "Apartment blocks are fine only when lighting, signs, and resident sightlines are clear.",
  "Avoid leaving jerseys, bags, electronics, or luggage visible in the car.",
  "Screenshot the exact street sign before walking away.",
  "Set a return reminder 20 minutes before posted restrictions change.",
];

export const fanZonePassFeatures = [
  "Destination curb rating before you leave",
  "Return-to-car timer and sign reminder",
  "Break-in risk alerts as event crowds shift",
  "Share parking plan with friends or family",
  "Fan-zone safe-walk route back to the car",
];

export function getRecommendedZone() {
  return [...parkingZones].sort((a, b) => b.score - a.score)[0];
}

export function getRecommendedStreet() {
  return [...streetSegments].sort((a, b) => b.score - a.score)[0];
}
