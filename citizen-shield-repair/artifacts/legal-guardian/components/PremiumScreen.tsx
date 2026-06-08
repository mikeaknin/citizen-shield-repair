import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet, ViewStyle } from "react-native";

type PremiumScreenProps = {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
};

export function PremiumScreen({ children, style }: PremiumScreenProps) {
  return (
    <LinearGradient
      colors={["#000000", "#030303", "#080808"]}
      locations={[0, 0.54, 1]}
      start={{ x: 0.05, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, style]}
    >
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
