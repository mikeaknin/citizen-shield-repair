import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PremiumScreen } from "@/components/PremiumScreen";
import { useApp, Contact } from "@/context/AppContext";
import { usePasscode } from "@/context/PasscodeContext";
import { useColors } from "@/hooks/useColors";

function normalizePhone(value: string): string {
  const trimmed = value.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return trimmed;
  if (hasPlus) return `+${digits}`;
  if (digits.length === 10) return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return trimmed;
}

function isLikelyPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

function phoneKey(value: string): string {
  return value.replace(/\D/g, "");
}

function ContactCard({
  contact,
  onRemove,
}: {
  contact: Contact;
  onRemove: () => void;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.contactCard,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View
        style={[styles.avatar, { backgroundColor: colors.primary + "22" }]}
      >
        <Text style={[styles.avatarText, { color: colors.primary }]}>
          {contact.name.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.contactInfo}>
        <Text
          style={[styles.contactName, { color: colors.foreground }]}
          numberOfLines={1}
        >
          {contact.name}
        </Text>
        <Text style={[styles.contactPhone, { color: colors.mutedForeground }]}>
          {contact.phone}
        </Text>
        {!!contact.relationship?.trim() && (
          <Text style={[styles.contactRelationship, { color: colors.mutedForeground }]}>
            {contact.relationship}
          </Text>
        )}
      </View>
      <TouchableOpacity
        onPress={() => {
          Alert.alert("Remove Contact", `Remove ${contact.name}?`, [
            { text: "Cancel", style: "cancel" },
            {
              text: "Remove",
              style: "destructive",
              onPress: onRemove,
            },
          ]);
        }}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Feather name="trash-2" size={18} color={colors.mutedForeground} />
      </TouchableOpacity>
    </View>
  );
}

function AddContactForm({ onAdd }: { onAdd: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relationship, setRelationship] = useState("");
  const { addContact, contacts } = useApp();
  const colors = useColors();

  const handleAdd = async () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert("Missing Info", "Please enter a name and phone number.");
      return;
    }
    if (!isLikelyPhone(phone)) {
      Alert.alert("Check Phone Number", "Please enter a phone number with 7 to 15 digits.");
      return;
    }

    const formattedPhone = normalizePhone(phone);
    const duplicate = contacts.some((contact) => phoneKey(contact.phone) === phoneKey(formattedPhone));
    if (duplicate) {
      Alert.alert("Already Saved", "That phone number is already in your emergency contacts.");
      return;
    }

    await addContact({
      name: name.trim(),
      phone: formattedPhone,
      relationship: relationship.trim(),
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setName("");
    setPhone("");
    setRelationship("");
    onAdd();
  };

  return (
    <View
      style={[
        styles.formCard,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.formTitle, { color: colors.foreground }]}>
        Add Emergency Contact
      </Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Full name"
        placeholderTextColor={colors.mutedForeground}
        style={[
          styles.input,
          { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border },
        ]}
      />
      <TextInput
        value={phone}
        onChangeText={setPhone}
        placeholder="Phone number"
        placeholderTextColor={colors.mutedForeground}
        keyboardType="phone-pad"
        style={[
          styles.input,
          { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border },
        ]}
      />
      <TextInput
        value={relationship}
        onChangeText={setRelationship}
        placeholder="Relationship (optional)"
        placeholderTextColor={colors.mutedForeground}
        style={[
          styles.input,
          { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border },
        ]}
      />
      <TouchableOpacity
        onPress={handleAdd}
        style={[styles.addBtn, { backgroundColor: colors.primary }]}
        activeOpacity={0.8}
      >
        <Feather name="user-plus" size={16} color="#fff" />
        <Text style={styles.addBtnText}>Add Contact</Text>
      </TouchableOpacity>
    </View>
  );
}

function ContactReadinessCard({
  contactCount,
  hasPasscode,
}: {
  contactCount: number;
  hasPasscode: boolean;
}) {
  const colors = useColors();
  const items = [
    {
      label: contactCount > 0 ? `${contactCount} emergency contact${contactCount === 1 ? "" : "s"} saved` : "Add at least one trusted contact",
      complete: contactCount > 0,
    },
    {
      label: contactCount >= 2 ? "Backup contact ready" : "Add a second contact if possible",
      complete: contactCount >= 2,
    },
    {
      label: hasPasscode ? "History passcode is enabled" : "Set a passcode in History to protect reports",
      complete: hasPasscode,
    },
  ];
  const completed = items.filter((item) => item.complete).length;
  const scoreColor = completed === items.length ? colors.success : completed >= 2 ? colors.warning : colors.accent;

  return (
    <View style={[styles.readinessCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.readinessHeader}>
        <View style={[styles.readinessIcon, { backgroundColor: scoreColor + "18" }]}>
          <Feather name="check-square" size={16} color={scoreColor} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.readinessTitle, { color: colors.foreground }]}>Emergency Readiness</Text>
          <Text style={[styles.readinessSub, { color: colors.mutedForeground }]}>
            {completed}/{items.length} setup steps complete
          </Text>
        </View>
      </View>

      {items.map((item) => (
        <View key={item.label} style={styles.readinessRow}>
          <Feather
            name={item.complete ? "check-circle" : "circle"}
            size={14}
            color={item.complete ? colors.success : colors.mutedForeground}
          />
          <Text style={[styles.readinessText, { color: colors.foreground }]}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

export default function ContactsScreen() {
  const { contacts, removeContact, sendEmergencyAlert } = useApp();
  const { hasPasscode } = usePasscode();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [showForm, setShowForm] = useState(false);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <PremiumScreen>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={[styles.header, { paddingTop: topPad + 12 }]}>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>
              Emergency Contacts
            </Text>
            <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
              {contacts.length} contact{contacts.length !== 1 ? "s" : ""} saved
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowForm(!showForm)}
            style={[styles.headerBtn, { backgroundColor: colors.primary + "18" }]}
          >
            <Feather name={showForm ? "x" : "plus"} size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: 40 + bottomPad },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {contacts.length > 0 && (
            <TouchableOpacity
              style={[styles.broadcastBtn, { backgroundColor: colors.accent }]}
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                Alert.alert(
                  "Prepare Emergency SMS?",
                  `This will open a message to ${contacts.length} saved contact${contacts.length === 1 ? "" : "s"} with your location if available. Send it only when you want those contacts notified.`,
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Prepare SMS",
                      style: "destructive",
                      onPress: () => sendEmergencyAlert(),
                    },
                  ],
                );
              }}
              activeOpacity={0.85}
            >
              <Feather name="alert-octagon" size={18} color="#fff" />
              <Text style={styles.broadcastBtnText}>
                Prepare Emergency SMS
              </Text>
            </TouchableOpacity>
          )}

          <ContactReadinessCard contactCount={contacts.length} hasPasscode={hasPasscode} />

          {showForm && (
            <AddContactForm onAdd={() => setShowForm(false)} />
          )}

          {contacts.length === 0 && !showForm && (
            <View style={styles.emptyState}>
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: colors.primary + "18" },
                ]}
              >
                <Feather name="users" size={36} color={colors.primary} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                No Emergency Contacts
              </Text>
              <Text
                style={[styles.emptyText, { color: colors.mutedForeground }]}
              >
                Add trusted contacts who will receive your location and an alert
                when you trigger the emergency button.
              </Text>
              <TouchableOpacity
                onPress={() => setShowForm(true)}
                style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
                activeOpacity={0.8}
              >
                <Feather name="user-plus" size={16} color="#fff" />
                <Text style={styles.emptyBtnText}>Add First Contact</Text>
              </TouchableOpacity>
            </View>
          )}

          {contacts.map((c) => (
            <ContactCard
              key={c.id}
              contact={c}
              onRemove={() => removeContact(c.id)}
            />
          ))}

          <View
            style={[
              styles.infoCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.infoRow}>
              <Feather name="map-pin" size={16} color={colors.primary} />
              <Text style={[styles.infoText, { color: colors.foreground }]}>
                Your GPS location is included in the alert
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Feather name="message-square" size={16} color={colors.primary} />
              <Text style={[styles.infoText, { color: colors.foreground }]}>
                Contacts receive an SMS with your location link
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Feather name="shield" size={16} color={colors.primary} />
              <Text style={[styles.infoText, { color: colors.foreground }]}>
                Contacts are stored locally on your device
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </PremiumScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-end",
  },
  headerCenter: { flex: 1, alignItems: "center", paddingHorizontal: 58 },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold", textAlign: "center" },
  headerSub: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: 3, textAlign: "center" },
  headerBtn: {
    position: "absolute",
    right: 20,
    bottom: 16,
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, gap: 12 },
  broadcastBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: "#EF4444",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  broadcastBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  formCard: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  formTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: 10,
    marginTop: 4,
  },
  addBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" },
  contactCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 19, fontFamily: "Inter_700Bold" },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  contactPhone: { fontSize: 15, fontFamily: "Inter_400Regular", marginTop: 3 },
  contactRelationship: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 3 },
  readinessCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  readinessHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  readinessIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  readinessTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  readinessSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  readinessRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  readinessText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  emptyState: { alignItems: "center", paddingVertical: 40, gap: 12 },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  emptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  emptyBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" },
  infoCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    gap: 10,
    marginTop: 4,
  },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  infoText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 20 },
});
