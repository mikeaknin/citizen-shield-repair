import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PremiumScreen } from "@/components/PremiumScreen";
import { useApp } from "@/context/AppContext";
import { allStateCodes, getStateByCode, getStateByJurisdiction, StateRights } from "@/data/rightsData";
import { useColors } from "@/hooks/useColors";

function StatePicker({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (code: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const colors = useColors();

  const options = [{ label: "General U.S.", value: "GENERAL" }, ...allStateCodes];
  const filtered = options.filter((s) =>
    s.label.toLowerCase().includes(search.toLowerCase()),
  );
  const selectedState = options.find((s) => s.value === selected);

  return (
    <View>
      <Pressable
        onPress={() => setOpen(!open)}
        style={[
          styles.pickerBtn,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Feather name="map-pin" size={16} color={colors.primary} />
        <Text style={[styles.pickerBtnText, { color: colors.foreground }]}>
          {selectedState?.label ?? "Select your state"}
        </Text>
        <Feather
          name={open ? "chevron-up" : "chevron-down"}
          size={16}
          color={colors.mutedForeground}
        />
      </Pressable>

      {open && (
        <View
          style={[
            styles.dropdown,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search state..."
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.searchInput,
              {
                backgroundColor: colors.background,
                color: colors.foreground,
                borderColor: colors.border,
              },
            ]}
          />
          <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
            {filtered.map((s) => (
              <TouchableOpacity
                key={s.value}
                onPress={() => {
                  onSelect(s.value);
                  setOpen(false);
                  setSearch("");
                }}
                style={[
                  styles.dropdownItem,
                  s.value === selected && {
                    backgroundColor: colors.primary + "18",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.dropdownItemText,
                    {
                      color:
                        s.value === selected
                          ? colors.primary
                          : colors.foreground,
                      fontFamily:
                        s.value === selected
                          ? "Inter_600SemiBold"
                          : "Inter_400Regular",
                    },
                  ]}
                >
                  {s.label}
                </Text>
                {s.value === selected && (
                  <Feather name="check" size={14} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

function GeneralRightsDetail() {
  const colors = useColors();

  return (
    <>
      <View style={[styles.syncCard, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}>
        <View style={[styles.syncIcon, { backgroundColor: colors.primary + "18" }]}>
          <Feather name="map" size={16} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.syncTitle, { color: colors.foreground }]}>General U.S. Guidance</Text>
          <Text style={[styles.syncText, { color: colors.mutedForeground }]}>
            Select a state for more specific notes. State laws and local rules can change.
          </Text>
        </View>
      </View>

      {[
        {
          icon: "message-circle",
          title: "Silence",
          text: "You can calmly say you are invoking your right to remain silent. Do not lie or argue.",
          color: colors.primary,
        },
        {
          icon: "search",
          title: "Searches",
          text: "You can calmly say you do not consent to a search. Do not physically interfere with officers.",
          color: colors.warning,
        },
        {
          icon: "video",
          title: "Recording",
          text: "Recording police in public is generally protected when you are not interfering, but audio-recording rules vary by state.",
          color: colors.primary,
        },
        {
          icon: "truck",
          title: "Traffic Stops",
          text: "If driving, you generally must provide license, registration, and proof of insurance when lawfully stopped.",
          color: colors.warning,
        },
      ].map((section) => (
        <View
          key={section.title}
          style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.infoCardHeader}>
            <View style={[styles.infoIcon, { backgroundColor: section.color + "22" }]}>
              <Feather name={section.icon as any} size={16} color={section.color} />
            </View>
            <Text style={[styles.infoCardTitle, { color: colors.foreground }]}>{section.title}</Text>
          </View>
          <Text style={[styles.bulletText, { color: colors.foreground }]}>{section.text}</Text>
        </View>
      ))}

      <DisclaimerCard />
    </>
  );
}

function DisclaimerCard() {
  const colors = useColors();
  return (
    <View
      style={[
        styles.disclaimerCard,
        { backgroundColor: colors.muted, borderColor: colors.border },
      ]}
    >
      <Feather name="info" size={14} color={colors.mutedForeground} />
      <Text style={[styles.disclaimerText, { color: colors.mutedForeground }]}>
        This information is educational and not legal advice. Laws change and
        vary. Consult a licensed attorney for your situation.
      </Text>
    </View>
  );
}

function PrivacyTrustCard() {
  const colors = useColors();
  const items = [
    {
      icon: "hard-drive" as const,
      title: "Stored on this device/browser",
      text: "Saved sessions, transcripts, incident details, contacts, jurisdiction, and passcode settings use local app storage for this install.",
    },
    {
      icon: "zap" as const,
      title: "AI analysis only uses report content",
      text: "When you tap Analyze, the saved transcript, detected phrases, jurisdiction, and incident details are sent for analysis. Do not add private details you do not want reviewed.",
    },
    {
      icon: "trash-2" as const,
      title: "You control deletion",
      text: "History lets you delete one session or all saved sessions from this device/browser. Export important reports before deleting.",
    },
    {
      icon: "alert-triangle" as const,
      title: "Safety limits",
      text: "This app provides legal information, not legal advice. Follow lawful orders, do not physically resist, and contact a licensed attorney for case-specific guidance.",
    },
  ];

  return (
    <View style={[styles.trustCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.trustHeader}>
        <View style={[styles.trustIcon, { backgroundColor: colors.success + "18" }]}>
          <Feather name="lock" size={16} color={colors.success} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.trustTitle, { color: colors.foreground }]}>Privacy & Trust</Text>
          <Text style={[styles.trustSub, { color: colors.mutedForeground }]}>
            Clear expectations for sensitive stop reports.
          </Text>
        </View>
      </View>

      {items.map((item) => (
        <View key={item.title} style={[styles.trustItem, { borderColor: colors.border }]}>
          <View style={[styles.trustItemIcon, { backgroundColor: colors.primary + "12" }]}>
            <Feather name={item.icon} size={14} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.trustItemTitle, { color: colors.foreground }]}>{item.title}</Text>
            <Text style={[styles.trustItemText, { color: colors.mutedForeground }]}>{item.text}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function RightsDetail({ rights }: { rights: StateRights }) {
  const colors = useColors();

  return (
    <>
      <View style={styles.badgeRow}>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: rights.stopAndIdentify
                ? colors.warning + "22"
                : colors.success + "22",
            },
          ]}
        >
          <Feather
            name={rights.stopAndIdentify ? "alert-circle" : "check-circle"}
            size={12}
            color={rights.stopAndIdentify ? colors.warning : colors.success}
          />
          <Text
            style={[
              styles.badgeText,
              {
                color: rights.stopAndIdentify ? colors.warning : colors.success,
              },
            ]}
          >
            {rights.stopAndIdentify
              ? "Stop & ID Required"
              : "No Stop & ID Law"}
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor:
                rights.recordingLaw === "one-party"
                  ? colors.success + "22"
                  : colors.warning + "22",
            },
          ]}
        >
          <Feather
            name="video"
            size={12}
            color={
              rights.recordingLaw === "one-party"
                ? colors.success
                : colors.warning
            }
          />
          <Text
            style={[
              styles.badgeText,
              {
                color:
                  rights.recordingLaw === "one-party"
                    ? colors.success
                    : colors.warning,
              },
            ]}
          >
            {rights.recordingLaw === "one-party"
              ? "1-Party Consent"
              : "2-Party Consent"}
          </Text>
        </View>
      </View>

      {[
        {
          icon: "key",
          title: "Key Rights",
          content: rights.keyRights,
          color: colors.primary,
        },
        {
          icon: "truck",
          title: "Vehicle Stop",
          content: [rights.vehicleStop],
          color: colors.warning,
        },
        {
          icon: "home",
          title: "At Your Door",
          content: [rights.atHome],
          color: colors.success,
        },
        {
          icon: "video",
          title: "Recording Police",
          content: [rights.recordingNote],
          color: colors.primary,
        },
      ].map((section) => (
        <View
          key={section.title}
          style={[
            styles.infoCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.infoCardHeader}>
            <View
              style={[
                styles.infoIcon,
                { backgroundColor: section.color + "22" },
              ]}
            >
              <Feather
                name={section.icon as any}
                size={16}
                color={section.color}
              />
            </View>
            <Text
              style={[styles.infoCardTitle, { color: colors.foreground }]}
            >
              {section.title}
            </Text>
          </View>
          {section.content.map((item, i) => (
            <View key={i} style={styles.bulletRow}>
              <View
                style={[styles.bullet, { backgroundColor: section.color }]}
              />
              <Text
                style={[styles.bulletText, { color: colors.foreground }]}
              >
                {item}
              </Text>
            </View>
          ))}
        </View>
      ))}

      <DisclaimerCard />
    </>
  );
}

export default function RightsScreen() {
  const { jurisdiction, setJurisdiction } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const selectedRights = getStateByJurisdiction(jurisdiction);
  const selectedState = selectedRights?.code ?? "GENERAL";
  const rights = selectedState === "GENERAL" ? undefined : getStateByCode(selectedState);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const handleSelectState = (code: string) => {
    if (code === "GENERAL") {
      setJurisdiction("General U.S.");
      return;
    }

    const state = getStateByCode(code);
    setJurisdiction(state?.name ?? "General U.S.");
  };

  return (
    <PremiumScreen>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Legal Rights
        </Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          State-aware notes synced with Shield Mode
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 40 + bottomPad },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <StatePicker selected={selectedState} onSelect={handleSelectState} />
        <View style={[styles.syncCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.syncIcon, { backgroundColor: colors.primary + "18" }]}>
            <Feather name="link" size={15} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.syncTitle, { color: colors.foreground }]}>Synced Jurisdiction</Text>
            <Text style={[styles.syncText, { color: colors.mutedForeground }]}>
              Shield Mode, AI analysis, History, and reports will use:{" "}
              <Text style={{ color: colors.primary, fontFamily: "Inter_700Bold" }}>{jurisdiction}</Text>
            </Text>
          </View>
        </View>
        <PrivacyTrustCard />
        {rights ? (
          <RightsDetail rights={rights} />
        ) : selectedState === "GENERAL" ? (
          <GeneralRightsDetail />
        ) : (
          <View style={styles.noData}>
            <Feather name="search" size={32} color={colors.mutedForeground} />
            <Text style={[styles.noDataText, { color: colors.mutedForeground }]}>
              Select a state to view your rights
            </Text>
          </View>
        )}
      </ScrollView>
    </PremiumScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    alignItems: "center",
  },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold", textAlign: "center" },
  headerSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 3,
    textAlign: "center",
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20 },
  pickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 15,
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  pickerBtnText: { flex: 1, fontSize: 16, fontFamily: "Inter_500Medium" },
  dropdown: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  searchInput: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    marginBottom: 8,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 12,
    minHeight: 44,
    borderRadius: 8,
  },
  dropdownItemText: { fontSize: 15 },
  badgeRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    marginBottom: 16,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 20,
  },
  badgeText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  syncCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  syncIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  syncTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 3 },
  syncText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  infoCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  infoCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  infoCardTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 8,
  },
  bullet: { width: 7, height: 7, borderRadius: 4, marginTop: 8 },
  bulletText: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    flex: 1,
    lineHeight: 24,
  },
  disclaimerCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    marginTop: 4,
  },
  disclaimerText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
    lineHeight: 19,
  },
  trustCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
    gap: 10,
  },
  trustHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  trustIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  trustTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  trustSub: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18, marginTop: 2 },
  trustItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  trustItemIcon: { width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center", marginTop: 1 },
  trustItemTitle: { fontSize: 14, fontFamily: "Inter_700Bold", marginBottom: 3 },
  trustItemText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  noData: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 12,
  },
  noDataText: { fontSize: 16, fontFamily: "Inter_400Regular" },
});
