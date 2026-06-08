import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { LinearGradient } from "expo-linear-gradient";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  getRecommendedStreet,
  fanZoneEvents,
  parkingZones,
  ratingSignals,
  safetyLevelCopy,
  streetSegments,
  worldCupTips,
} from "@/data/safeParkData";
import { useColors } from "@/hooks/useColors";

function levelColor(level: string) {
  if (level === "low") return "#22C55E";
  if (level === "watch") return "#F59E0B";
  return "#EF4444";
}

function ScoreRing({ score, color }: { score: number; color: string }) {
  return (
    <View style={[styles.scoreRing, { borderColor: color }]}>
      <Text style={styles.scoreValue}>{score}</Text>
      <Text style={styles.scoreLabel}>SAFE PARK</Text>
    </View>
  );
}

function distanceMiles(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
) {
  const radiusMiles = 3958.8;
  const lat1 = (from.latitude * Math.PI) / 180;
  const lat2 = (to.latitude * Math.PI) / 180;
  const dLat = ((to.latitude - from.latitude) * Math.PI) / 180;
  const dLon = ((to.longitude - from.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return radiusMiles * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const knownDestinations = [
  { label: "2000 Alberta, Venice", latitude: 33.999, longitude: -118.4487 },
  { label: "Venice Beach Fan Zone", latitude: 33.9872, longitude: -118.4729 },
  { label: "Abbot Kinney", latitude: 33.9893, longitude: -118.4646 },
  { label: "Rose and Main", latitude: 33.9962, longitude: -118.4762 },
  { label: "Venice Canals", latitude: 33.9835, longitude: -118.4666 },
];

const arrivalOptions = ["Now", "Fri 11 AM", "Sat 1 PM", "Sat 5 PM", "After-party"];
const durationOptions = ["1 hr", "3 hrs", "All day", "Overnight"];

function resolveDestination(input: string) {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return null;
  return (
    knownDestinations.find((destination) => destination.label.toLowerCase().includes(normalized)) ??
    knownDestinations.find((destination) => normalized.includes(destination.label.toLowerCase().split(",")[0])) ??
    knownDestinations[0]
  );
}

function TopDownMap({ selectedId }: { selectedId: string }) {
  const colors = useColors();
  const pins = [
    { id: "rose-main", label: "Rose", left: "62%", top: "12%" },
    { id: "abbot-kinney", label: "Abbot", left: "47%", top: "45%" },
    { id: "windward", label: "Windward", left: "25%", top: "58%" },
    { id: "canals", label: "Canals", left: "54%", top: "72%" },
    { id: "lincoln-side-streets", label: "Lincoln", left: "71%", top: "48%" },
    { id: "oakwood-apartments", label: "Apts", left: "69%", top: "68%" },
    { id: "east-venice-apartments", label: "Alberta", left: "82%", top: "64%" },
  ];

  return (
    <View style={[styles.mapCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.mapWater} />
      <View style={[styles.mapRoad, styles.mapRoadMain]} />
      <View style={[styles.mapRoad, styles.mapRoadDiagonal]} />
      <View style={[styles.mapRoad, styles.mapRoadVertical]} />
      <View style={[styles.mapRoad, styles.mapRoadThinOne]} />
      <View style={[styles.mapRoad, styles.mapRoadThinTwo]} />
      <View style={styles.mapBlockA} />
      <View style={styles.mapBlockB} />
      <View style={styles.mapBlockC} />
      <Text style={styles.mapOceanLabel}>Pacific Ave</Text>
      <Text style={styles.mapVeniceLabel}>Venice Blvd</Text>
      {pins.map((pin) => {
        const zone = parkingZones.find((item) => item.id === pin.id);
        const active = pin.id === selectedId;
        const pinColor = levelColor(zone?.level ?? "watch");
        return (
          <View
            key={pin.id}
            style={[
              styles.mapPin,
              {
                left: pin.left as any,
                top: pin.top as any,
                backgroundColor: active ? pinColor : "#111827",
                borderColor: pinColor,
                transform: [{ scale: active ? 1.08 : 1 }],
              },
            ]}
          >
            <Text style={styles.mapPinText}>{pin.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function RiskScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [selectedId, setSelectedId] = useState(parkingZones[0].id);
  const [locating, setLocating] = useState(false);
  const [routing, setRouting] = useState(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [destinationText, setDestinationText] = useState("2000 Alberta, Venice");
  const [destination, setDestination] = useState(knownDestinations[0]);
  const [arrivalTime, setArrivalTime] = useState("Tonight");
  const [parkingDuration, setParkingDuration] = useState("3 hrs");
  const [planSaved, setPlanSaved] = useState(false);
  const selected = useMemo(
    () => parkingZones.find((zone) => zone.id === selectedId) ?? parkingZones[0],
    [selectedId],
  );
  const tone = safetyLevelCopy[selected.level];
  const accent = levelColor(selected.level);
  const safestStreet = useMemo(() => {
    if (!userLocation) return getRecommendedStreet();
    return [...streetSegments]
      .filter((segment) => segment.score >= 60)
      .sort((a, b) => {
        const aDistance = distanceMiles(userLocation, a);
        const bDistance = distanceMiles(userLocation, b);
        return b.score - a.score || aDistance - bDistance;
      })[0];
  }, [userLocation]);
  const safestNearDestination = useMemo(() => {
    return [...streetSegments]
      .filter((segment) => segment.score >= 58)
      .sort((a, b) => {
        const aDistance = distanceMiles(destination, a);
        const bDistance = distanceMiles(destination, b);
        return aDistance - bDistance || b.score - a.score;
      })[0];
  }, [destination]);
  const safestDistance = userLocation ? distanceMiles(userLocation, safestStreet) : null;
  const destinationDistance = distanceMiles(destination, safestNearDestination);

  const handleDestinationSearch = () => {
    const nextDestination = resolveDestination(destinationText);
    if (!nextDestination) {
      Alert.alert("Add a destination", "Type where you are going so Safe Park can rate curbs nearby.");
      return;
    }
    setDestination(nextDestination);
    Haptics.selectionAsync();
  };

  const requestLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Location off", "You can still compare Venice areas manually.");
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setUserLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Location ready", "Safe Park can now pick a safer marked curb and route you there.");
    } catch {
      Alert.alert("Could not locate", "Try again outside or choose an area manually.");
    } finally {
      setLocating(false);
    }
  };

  const routeToSafestStreet = async () => {
    setRouting(true);
    try {
      let origin = userLocation;
      if (!origin) {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Location needed", "Turn on location so Safe Park can route you from where you are.");
          return;
        }
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        origin = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setUserLocation(origin);
      }

      const destination = `${safestStreet.latitude},${safestStreet.longitude}`;
      const label = encodeURIComponent(`${safestStreet.street}, ${safestStreet.crossStreets}`);
      const url =
        Platform.OS === "ios"
          ? `http://maps.apple.com/?daddr=${destination}&q=${label}`
          : `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open maps", "Try again, or choose a marked safe curb manually.");
    } finally {
      setRouting(false);
    }
  };

  const routeToDestinationCurb = async () => {
    setRouting(true);
    try {
      const destinationCoords = `${safestNearDestination.latitude},${safestNearDestination.longitude}`;
      const label = encodeURIComponent(`${safestNearDestination.street}, ${safestNearDestination.crossStreets}`);
      const url =
        Platform.OS === "ios"
          ? `http://maps.apple.com/?daddr=${destinationCoords}&q=${label}`
          : `https://www.google.com/maps/dir/?api=1&destination=${destinationCoords}&travelmode=driving`;
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open maps", "Try again, or choose the recommended curb manually.");
    } finally {
      setRouting(false);
    }
  };

  const saveParkingPlan = () => {
    setPlanSaved(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      "Parking plan saved",
      `${safestNearDestination.street} is marked as your destination curb. Set a return reminder before walking away.`,
    );
  };

  const shareParkingPlan = async () => {
    try {
      await Share.share({
        message: `Safe Park plan: park near ${safestNearDestination.street} (${safestNearDestination.crossStreets}). Score ${safestNearDestination.score}. ${safestNearDestination.goNoGo}`,
      });
    } catch {
      Alert.alert("Could not share", "Try again after saving your parking plan.");
    }
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 110 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>VENICE FAN-ZONE PILOT</Text>
          <Text style={[styles.title, { color: colors.foreground }]}>Safe Park</Text>
          <Text style={styles.matchDayTag}>Match-day curb safety</Text>
        </View>
        <Pressable
          onPress={requestLocation}
          style={[styles.locateButton, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          {locating ? <ActivityIndicator size="small" color={colors.primary} /> : <Feather name="crosshair" size={18} color={colors.primary} />}
        </Pressable>
      </View>

      <TopDownMap selectedId={selected.id} />

      <LinearGradient
        colors={["#064E3B", "#075985", "#171717"]}
        style={[styles.hero, { borderColor: colors.border }]}
      >
        <View style={styles.heroTop}>
          <View style={[styles.liveBadge, { backgroundColor: "#FACC1520", borderColor: "#FACC1566" }]}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Official fan-zone mode</Text>
          </View>
          <Text style={[styles.distance, { color: colors.mutedForeground }]}>{selected.distance}</Text>
        </View>

        <View style={styles.heroBody}>
          <ScoreRing score={selected.score} color={accent} />
          <View style={styles.heroCopy}>
            <Text style={[styles.zoneName, { color: colors.foreground }]}>{selected.name}</Text>
            <Text style={[styles.zoneArea, { color: colors.mutedForeground }]}>{selected.area}</Text>
            <Text style={[styles.streetType, { color: colors.mutedForeground }]}>
              {selected.streetType === "apartment" ? "Apartment street parking" : `${selected.streetType} parking`}
            </Text>
            <View style={[styles.levelPill, { backgroundColor: accent + "18", borderColor: accent + "55" }]}>
              <Text style={[styles.levelText, { color: accent }]}>{tone.label}</Text>
            </View>
          </View>
        </View>
        <Text style={[styles.summary, { color: colors.foreground }]}>{selected.summary}</Text>
      </LinearGradient>

      <View style={[styles.routeCard, { backgroundColor: "#052E16", borderColor: "#22C55E66" }]}>
        <View style={styles.routeTop}>
          <View style={[styles.routeIcon, { backgroundColor: "#22C55E22" }]}>
            <Feather name="navigation" size={18} color="#86EFAC" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.routeTitle}>Route me to a safer curb</Text>
            <Text style={styles.routeSub}>
              {safestStreet.street} · {safestStreet.crossStreets}
              {safestDistance ? ` · ${safestDistance.toFixed(1)} mi estimate` : ""}
            </Text>
          </View>
          <Text style={styles.routeScore}>{safestStreet.score}</Text>
        </View>
        <Text style={styles.routeWhy}>{safestStreet.goNoGo}</Text>
        <Pressable
          onPress={routeToSafestStreet}
          disabled={routing}
          style={[styles.routeButton, { opacity: routing ? 0.68 : 1 }]}
        >
          {routing ? <ActivityIndicator size="small" color="#052E16" /> : <Feather name="map" size={17} color="#052E16" />}
          <Text style={styles.routeButtonText}>{routing ? "Finding route..." : "Open directions"}</Text>
        </Pressable>
      </View>

      <View style={styles.destinationCard}>
        <View style={styles.destinationHeader}>
          <View style={styles.destinationIcon}>
            <Feather name="flag" size={17} color="#FACC15" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.destinationTitle}>Safe curb near destination</Text>
            <Text style={styles.destinationSub}>
              Type where she is going, then Safe Park rates parking around that destination.
            </Text>
          </View>
        </View>
        <View style={styles.tripDetailGrid}>
          <View style={styles.tripDetailBlock}>
            <Text style={styles.tripDetailLabel}>ARRIVAL</Text>
            <View style={styles.optionRow}>
              {arrivalOptions.map((option) => {
                const active = option === arrivalTime;
                return (
                  <Pressable
                    key={option}
                    onPress={() => {
                      setArrivalTime(option);
                      Haptics.selectionAsync();
                    }}
                    style={[
                      styles.optionPill,
                      {
                        backgroundColor: active ? "#FACC1520" : colors.muted,
                        borderColor: active ? "#FACC1566" : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.optionText, { color: active ? "#FACC15" : colors.foreground }]}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={styles.tripDetailBlock}>
            <Text style={styles.tripDetailLabel}>PARKING FOR</Text>
            <View style={styles.optionRow}>
              {durationOptions.map((option) => {
                const active = option === parkingDuration;
                return (
                  <Pressable
                    key={option}
                    onPress={() => {
                      setParkingDuration(option);
                      Haptics.selectionAsync();
                    }}
                    style={[
                      styles.optionPill,
                      {
                        backgroundColor: active ? "#22C55E1F" : colors.muted,
                        borderColor: active ? "#22C55E66" : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.optionText, { color: active ? "#22C55E" : colors.foreground }]}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
        <View style={styles.destinationInputRow}>
          <TextInput
            value={destinationText}
            onChangeText={setDestinationText}
            placeholder="Venice destination"
            placeholderTextColor={colors.mutedForeground}
            style={styles.destinationInput}
            returnKeyType="search"
            onSubmitEditing={handleDestinationSearch}
          />
          <Pressable onPress={handleDestinationSearch} style={[styles.destinationButton, { backgroundColor: colors.primary }]}>
            <Feather name="search" size={17} color="#fff" />
          </Pressable>
        </View>
        <View style={styles.destinationResult}>
          <View style={styles.segmentTop}>
            <View style={styles.segmentCopy}>
              <Text style={[styles.segmentStreet, { color: "#ECFDF5" }]}>{safestNearDestination.street}</Text>
              <Text style={[styles.segmentCross, { color: "#BBF7D0" }]}>
                {safestNearDestination.crossStreets} · {destinationDistance.toFixed(1)} mi from {destination.label}
              </Text>
              <Text style={[styles.tripContext, { color: "#FACC15" }]}>
                {arrivalTime} arrival · parked {parkingDuration}
              </Text>
            </View>
            <View style={styles.destinationScoreBox}>
              <Text style={styles.destinationScore}>{safestNearDestination.score}</Text>
              <Text style={styles.destinationScoreLabel}>SAFE</Text>
            </View>
          </View>
          <Text style={styles.destinationGo}>{safestNearDestination.goNoGo}</Text>
        </View>
        <Pressable
          onPress={routeToDestinationCurb}
          disabled={routing}
          style={[styles.routeButton, { opacity: routing ? 0.68 : 1 }]}
        >
          {routing ? <ActivityIndicator size="small" color="#052E16" /> : <Feather name="navigation" size={17} color="#052E16" />}
          <Text style={styles.routeButtonText}>Directions to this curb</Text>
        </Pressable>
        <View style={styles.planActions}>
          <Pressable
            onPress={saveParkingPlan}
            style={[
              styles.planButton,
              {
                backgroundColor: planSaved ? "#22C55E22" : colors.muted,
                borderColor: planSaved ? "#22C55E66" : colors.border,
              },
            ]}
          >
            <Feather name={planSaved ? "check-circle" : "bookmark"} size={16} color={planSaved ? "#22C55E" : colors.foreground} />
            <Text style={[styles.planButtonText, { color: planSaved ? "#22C55E" : colors.foreground }]}>
              {planSaved ? "Plan saved" : "Save plan"}
            </Text>
          </Pressable>
          <Pressable
            onPress={shareParkingPlan}
            style={[styles.planButton, { backgroundColor: colors.muted, borderColor: colors.border }]}
          >
            <Feather name="send" size={16} color={colors.foreground} />
            <Text style={[styles.planButtonText, { color: colors.foreground }]}>Share</Text>
          </Pressable>
          <Pressable
            onPress={() => Alert.alert("Return reminder", "Prototype: remind me before meter, tow, or street-sweeping risk changes.")}
            style={[styles.planButton, { backgroundColor: colors.muted, borderColor: colors.border }]}
          >
            <Feather name="clock" size={16} color={colors.foreground} />
            <Text style={[styles.planButtonText, { color: colors.foreground }]}>Timer</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.selector}>
        {parkingZones.map((zone) => {
          const active = zone.id === selectedId;
          return (
            <Pressable
              key={zone.id}
              onPress={() => {
                setSelectedId(zone.id);
                Haptics.selectionAsync();
              }}
              style={[
                styles.zoneChip,
                {
                  backgroundColor: active ? colors.primary : colors.card,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={[styles.zoneChipText, { color: active ? "#fff" : colors.foreground }]}>{zone.name}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.overflowCard, { backgroundColor: "#451A03", borderColor: "#F59E0B66" }]}>
        <Feather name="navigation" size={18} color="#FBBF24" />
        <Text style={styles.overflowText}>
          Venice Beach is a real World Cup fan-zone destination. Safe Park should rank every realistic curb: beach-adjacent blocks, commercial streets, apartment side streets, inland residential grids, and quiet pockets like Alberta where parking may actually be open.
        </Text>
      </View>

      <View style={[styles.eventCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.eventHeader}>
          <View style={[styles.aiIcon, { backgroundColor: "#60A5FA1F" }]}>
            <Feather name="calendar" size={17} color="#60A5FA" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Venice Fan Zone schedule</Text>
            <Text style={[styles.aiSub, { color: colors.mutedForeground }]}>
              Parking pressure changes by match window, vendors, music, and after-party crowds.
            </Text>
          </View>
        </View>
        {fanZoneEvents.map((event) => (
          <View key={event.date} style={[styles.eventRow, { borderColor: colors.border }]}>
            <Text style={[styles.eventDate, { color: colors.foreground }]}>{event.date}</Text>
            <Text style={[styles.eventLabel, { color: "#FACC15" }]}>{event.label}</Text>
            {event.matches.map((match) => (
              <View key={match} style={styles.matchRow}>
                <Feather name="tv" size={14} color="#60A5FA" />
                <Text style={[styles.matchText, { color: colors.mutedForeground }]}>{match}</Text>
              </View>
            ))}
            <Text style={[styles.eventNote, { color: colors.mutedForeground }]}>{event.crowdNote}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.aiCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.aiHeader}>
          <View style={[styles.aiIcon, { backgroundColor: colors.primary + "18" }]}>
            <Feather name="cpu" size={17} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>AI curb rating system</Text>
            <Text style={[styles.aiSub, { color: colors.mutedForeground }]}>
              Every public parking segment gets a score, confidence level, and reason.
            </Text>
          </View>
        </View>
        <View style={styles.signalGrid}>
          {ratingSignals.slice(0, 4).map((signal) => (
            <View key={signal.id} style={[styles.signalPill, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Text style={[styles.signalWeight, { color: colors.primary }]}>{signal.weight}%</Text>
              <Text style={[styles.signalLabel, { color: colors.foreground }]}>{signal.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Street segment ratings</Text>
        <Text style={[styles.segmentCount, { color: colors.mutedForeground }]}>{streetSegments.length} sample curbs</Text>
      </View>
      {streetSegments.map((segment) => {
        const segmentColor = segment.score >= 72 ? "#22C55E" : segment.score >= 60 ? "#F59E0B" : "#EF4444";
        return (
          <View key={segment.id} style={[styles.segmentCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.segmentTop}>
              <View style={styles.segmentCopy}>
                <Text style={[styles.segmentStreet, { color: colors.foreground }]}>{segment.street}</Text>
            <Text style={[styles.segmentCross, { color: colors.mutedForeground }]}>
              {segment.crossStreets} · {segment.neighborhood}
            </Text>
              </View>
              <Text style={[styles.segmentScore, { color: segmentColor }]}>{segment.score}</Text>
            </View>
            <View style={styles.segmentMeta}>
              <Text style={[styles.metaPill, { color: segmentColor, borderColor: segmentColor + "55", backgroundColor: segmentColor + "14" }]}>
                {segment.breakInRisk} break-in risk
              </Text>
              <Text style={[styles.metaPill, { color: colors.mutedForeground, borderColor: colors.border, backgroundColor: colors.muted }]}>
                {segment.confidence} confidence
              </Text>
            </View>
            <Text style={[styles.segmentWhy, { color: colors.mutedForeground }]}>{segment.why}</Text>
            <Text style={[styles.segmentGo, { color: colors.foreground }]}>{segment.goNoGo}</Text>
          </View>
        );
      })}

      <View style={styles.factorGrid}>
        {selected.factors.map((factor) => (
          <View key={factor.id} style={[styles.factorCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.factorHeader}>
              <Text style={[styles.factorLabel, { color: colors.foreground }]}>{factor.label}</Text>
              <Text style={[styles.factorScore, { color: levelColor(factor.score >= 75 ? "low" : factor.score >= 60 ? "watch" : "elevated") }]}>
                {factor.score}
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: colors.muted }]}>
              <View style={[styles.fill, { width: `${factor.score}%`, backgroundColor: accent }]} />
            </View>
            <Text style={[styles.factorDetail, { color: colors.mutedForeground }]}>{factor.detail}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.notesCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Street read</Text>
        <View style={styles.noteRow}>
          <Feather name="video" size={16} color={colors.primary} />
          <Text style={[styles.noteText, { color: colors.mutedForeground }]}>{selected.cameraNote}</Text>
        </View>
        <View style={styles.noteRow}>
          <Feather name="sun" size={16} color={colors.primary} />
          <Text style={[styles.noteText, { color: colors.mutedForeground }]}>{selected.lightingNote}</Text>
        </View>
        <View style={styles.noteRow}>
          <Feather name="shield" size={16} color={colors.primary} />
          <Text style={[styles.noteText, { color: colors.mutedForeground }]}>{selected.patrolNote}</Text>
        </View>
      </View>

      <View style={[styles.tipsCard, { backgroundColor: "#172554", borderColor: "#60A5FA55" }]}>
        <Text style={styles.tipsTitle}>Next week event checklist</Text>
        {worldCupTips.map((tip) => (
          <View key={tip} style={styles.tipRow}>
            <Feather name="check" size={15} color="#93C5FD" />
            <Text style={styles.tipText}>{tip}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 18, gap: 16 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  eyebrow: { fontFamily: "Inter_800ExtraBold", fontSize: 12, letterSpacing: 0 },
  title: { fontFamily: "Inter_800ExtraBold", fontSize: 38, letterSpacing: 0 },
  matchDayTag: { color: "#FACC15", fontFamily: "Inter_800ExtraBold", fontSize: 13, marginTop: 2, textTransform: "uppercase" },
  locateButton: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  mapCard: { height: 250, borderRadius: 18, borderWidth: 1, overflow: "hidden" },
  mapWater: { position: "absolute", left: -40, top: -20, bottom: -20, width: 130, backgroundColor: "#164E63" },
  mapRoad: { position: "absolute", backgroundColor: "#334155", borderRadius: 999 },
  mapRoadMain: { left: 80, right: 18, top: 112, height: 26, transform: [{ rotate: "-10deg" }] },
  mapRoadDiagonal: { left: 112, width: 28, top: -20, bottom: -20, transform: [{ rotate: "18deg" }] },
  mapRoadVertical: { left: 210, width: 24, top: 0, bottom: 0 },
  mapRoadThinOne: { left: 92, right: 10, top: 52, height: 12, transform: [{ rotate: "-4deg" }] },
  mapRoadThinTwo: { left: 78, right: 36, bottom: 48, height: 12, transform: [{ rotate: "7deg" }] },
  mapBlockA: { position: "absolute", right: 22, top: 22, width: 92, height: 58, borderRadius: 10, backgroundColor: "#1F2937", borderWidth: 1, borderColor: "#475569" },
  mapBlockB: { position: "absolute", right: 86, bottom: 24, width: 82, height: 64, borderRadius: 10, backgroundColor: "#1F2937", borderWidth: 1, borderColor: "#475569" },
  mapBlockC: { position: "absolute", left: 142, top: 76, width: 58, height: 58, borderRadius: 10, backgroundColor: "#1F2937", borderWidth: 1, borderColor: "#475569" },
  mapOceanLabel: { position: "absolute", left: 12, top: 18, color: "#A5F3FC", fontFamily: "Inter_800ExtraBold", fontSize: 12 },
  mapVeniceLabel: { position: "absolute", right: 18, top: 144, color: "#CBD5E1", fontFamily: "Inter_700Bold", fontSize: 12 },
  mapPin: { position: "absolute", minWidth: 62, minHeight: 32, borderRadius: 999, borderWidth: 2, alignItems: "center", justifyContent: "center", paddingHorizontal: 9 },
  mapPinText: { color: "#fff", fontFamily: "Inter_800ExtraBold", fontSize: 11 },
  hero: { borderRadius: 18, borderWidth: 1, padding: 18, gap: 18, overflow: "hidden" },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  liveBadge: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 7 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#FACC15" },
  liveText: { color: "#FEF9C3", fontFamily: "Inter_700Bold", fontSize: 12 },
  distance: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  heroBody: { flexDirection: "row", alignItems: "center", gap: 18 },
  scoreRing: { width: 118, height: 118, borderRadius: 59, borderWidth: 9, alignItems: "center", justifyContent: "center", backgroundColor: "#020617" },
  scoreValue: { color: "#fff", fontFamily: "Inter_800ExtraBold", fontSize: 38 },
  scoreLabel: { color: "#CBD5E1", fontFamily: "Inter_800ExtraBold", fontSize: 9, letterSpacing: 0 },
  heroCopy: { flex: 1, gap: 8 },
  zoneName: { fontFamily: "Inter_800ExtraBold", fontSize: 28, letterSpacing: 0 },
  zoneArea: { fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 20 },
  streetType: { fontFamily: "Inter_800ExtraBold", fontSize: 11, letterSpacing: 0, textTransform: "uppercase" },
  levelPill: { alignSelf: "flex-start", borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  levelText: { fontFamily: "Inter_800ExtraBold", fontSize: 12 },
  summary: { fontFamily: "Inter_500Medium", fontSize: 15, lineHeight: 22 },
  selector: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  zoneChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 9 },
  zoneChipText: { fontFamily: "Inter_700Bold", fontSize: 13 },
  factorGrid: { gap: 10 },
  factorCard: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  factorHeader: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  factorLabel: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 15 },
  factorScore: { fontFamily: "Inter_800ExtraBold", fontSize: 16 },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
  factorDetail: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18 },
  notesCard: { borderWidth: 1, borderRadius: 14, padding: 15, gap: 12 },
  sectionTitle: { fontFamily: "Inter_800ExtraBold", fontSize: 18 },
  aiCard: { borderWidth: 1, borderRadius: 14, padding: 15, gap: 12 },
  aiHeader: { flexDirection: "row", gap: 12, alignItems: "center" },
  aiIcon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  aiSub: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19, marginTop: 3 },
  signalGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  signalPill: { borderWidth: 1, borderRadius: 12, padding: 10, width: "48%", minHeight: 72, gap: 5 },
  signalWeight: { fontFamily: "Inter_800ExtraBold", fontSize: 15 },
  signalLabel: { fontFamily: "Inter_600SemiBold", fontSize: 12, lineHeight: 16 },
  sectionHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  segmentCount: { fontFamily: "Inter_700Bold", fontSize: 12 },
  segmentCard: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  segmentTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  segmentCopy: { flex: 1, gap: 3 },
  segmentStreet: { fontFamily: "Inter_800ExtraBold", fontSize: 17 },
  segmentCross: { fontFamily: "Inter_500Medium", fontSize: 13, lineHeight: 18 },
  segmentScore: { fontFamily: "Inter_800ExtraBold", fontSize: 25 },
  segmentMeta: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  metaPill: { overflow: "hidden", borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5, fontFamily: "Inter_800ExtraBold", fontSize: 11, textTransform: "uppercase" },
  segmentWhy: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 },
  segmentGo: { fontFamily: "Inter_700Bold", fontSize: 14, lineHeight: 20 },
  noteRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  noteText: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 20 },
  overflowCard: { borderWidth: 1, borderRadius: 14, padding: 14, flexDirection: "row", gap: 10, alignItems: "flex-start" },
  overflowText: { flex: 1, color: "#FEF3C7", fontFamily: "Inter_600SemiBold", fontSize: 14, lineHeight: 20 },
  eventCard: { borderWidth: 1, borderRadius: 14, padding: 15, gap: 12 },
  eventHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  eventRow: { borderTopWidth: 1, paddingTop: 12, gap: 5 },
  eventDate: { fontFamily: "Inter_800ExtraBold", fontSize: 16 },
  eventLabel: { fontFamily: "Inter_800ExtraBold", fontSize: 12, textTransform: "uppercase" },
  matchRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3 },
  matchText: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 13, lineHeight: 18 },
  eventNote: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19, marginTop: 3 },
  routeCard: { borderWidth: 1, borderRadius: 14, padding: 15, gap: 12 },
  routeTop: { flexDirection: "row", gap: 12, alignItems: "center" },
  routeIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  routeTitle: { color: "#DCFCE7", fontFamily: "Inter_800ExtraBold", fontSize: 18 },
  routeSub: { color: "#BBF7D0", fontFamily: "Inter_500Medium", fontSize: 13, lineHeight: 18, marginTop: 3 },
  routeScore: { color: "#86EFAC", fontFamily: "Inter_800ExtraBold", fontSize: 24 },
  routeWhy: { color: "#DCFCE7", fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 20 },
  routeButton: { minHeight: 46, borderRadius: 12, backgroundColor: "#86EFAC", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  routeButtonText: { color: "#052E16", fontFamily: "Inter_800ExtraBold", fontSize: 15 },
  destinationCard: {
    borderWidth: 2,
    borderRadius: 18,
    padding: 16,
    gap: 13,
    backgroundColor: "#022C22",
    borderColor: "#FACC15",
    shadowColor: "#FACC15",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 18,
    elevation: 4,
  },
  destinationHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  destinationIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#FACC151F", borderWidth: 1, borderColor: "#FACC1566", alignItems: "center", justifyContent: "center" },
  destinationTitle: { color: "#ECFDF5", fontFamily: "Inter_800ExtraBold", fontSize: 22, lineHeight: 27 },
  destinationSub: { color: "#BBF7D0", fontFamily: "Inter_500Medium", fontSize: 13, lineHeight: 19, marginTop: 3 },
  tripDetailGrid: { gap: 10 },
  tripDetailBlock: { gap: 7 },
  tripDetailLabel: { color: "#BBF7D0", fontFamily: "Inter_800ExtraBold", fontSize: 10, letterSpacing: 0 },
  optionRow: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  optionPill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 },
  optionText: { fontFamily: "Inter_800ExtraBold", fontSize: 12 },
  destinationInputRow: { flexDirection: "row", gap: 9 },
  destinationInput: { flex: 1, minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontFamily: "Inter_700Bold", fontSize: 15, backgroundColor: "#064E3B", borderColor: "#22C55E55", color: "#ECFDF5" },
  destinationButton: { width: 46, minHeight: 46, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  destinationResult: { borderWidth: 1, borderRadius: 14, padding: 13, gap: 10, backgroundColor: "#064E3B", borderColor: "#22C55E66" },
  destinationScoreBox: { width: 60, height: 60, borderRadius: 16, borderWidth: 1, borderColor: "#22C55E88", backgroundColor: "#22C55E1F", alignItems: "center", justifyContent: "center" },
  destinationScore: { color: "#86EFAC", fontFamily: "Inter_800ExtraBold", fontSize: 23 },
  destinationScoreLabel: { color: "#86EFAC", fontFamily: "Inter_800ExtraBold", fontSize: 9, marginTop: -2 },
  destinationGo: { color: "#ECFDF5", fontFamily: "Inter_700Bold", fontSize: 14, lineHeight: 20 },
  tripContext: { fontFamily: "Inter_800ExtraBold", fontSize: 11, marginTop: 4, textTransform: "uppercase" },
  planActions: { flexDirection: "row", gap: 8 },
  planButton: { flex: 1, minHeight: 42, borderWidth: 1, borderRadius: 12, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6, paddingHorizontal: 8 },
  planButtonText: { fontFamily: "Inter_800ExtraBold", fontSize: 12 },
  tipsCard: { borderWidth: 1, borderRadius: 14, padding: 15, gap: 10 },
  tipsTitle: { color: "#DBEAFE", fontFamily: "Inter_800ExtraBold", fontSize: 17 },
  tipRow: { flexDirection: "row", gap: 9, alignItems: "flex-start" },
  tipText: { flex: 1, color: "#BFDBFE", fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 20 },
});
