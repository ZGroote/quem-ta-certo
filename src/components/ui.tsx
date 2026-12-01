// Shared UI primitives. Keep screens built from these so the look stays consistent on iOS, Android and web.
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { useContext } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { HeaderHeightContext } from "expo-router/react-navigation";
import { colors, fonts, radius } from "@/lib/theme";

// Pre-blurred PNG instead of a huge boxShadow blur: same look, no expensive repaint while things animate or scroll.
export const GLOW = require("../../assets/images/glow.png");

export function Screen({ children, center }: { children: React.ReactNode; center?: boolean }) {
  // Under a stack header the header already covers the top inset; tab screens have no header.
  const hasHeader = (useContext(HeaderHeightContext) ?? 0) > 0;
  return (
    <SafeAreaView style={s.screen} edges={hasHeader ? ["left", "right"] : ["top", "left", "right"]}>
      <Image source={GLOW} pointerEvents="none" style={s.glow} />
      <ScrollView
        contentContainerStyle={[s.content, center && s.center]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={s.column}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Title({ children, accent }: { children: string; accent?: string }) {
  return (
    <Text style={s.title} accessibilityRole="header">
      {children}
      {accent ? <Text style={{ color: colors.accent }}> {accent}</Text> : null}
    </Text>
  );
}

export const Heading = ({ children }: { children: React.ReactNode }) => (
  <Text style={s.heading} accessibilityRole="header">
    {children}
  </Text>
);
export const Body = ({ children }: { children: React.ReactNode }) => <Text style={s.body}>{children}</Text>;

export const Muted = ({ children }: { children: React.ReactNode }) => <Text style={s.muted}>{children}</Text>;

export function Button({
  label,
  onPress,
  loading,
  disabled,
  variant = "primary",
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "ghost";
}) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy: loading }}
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [s.btn, variant === "ghost" && s.btnGhost, (pressed || off) && { opacity: 0.6 }]}
    >
      <View style={s.btnRow}>
        {loading ? <ActivityIndicator color={colors.text} /> : null}
        <Text style={s.btnText}>{label}</Text>
      </View>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[s.chip, selected && s.chipOn]}
    >
      <Text style={s.chipText}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        {...props}
        style={[s.input, props.multiline && { minHeight: 120, textAlignVertical: "top" }, props.style]}
      />
    </View>
  );
}

export const Card = ({ children }: { children: React.ReactNode }) => <View style={s.card}>{children}</View>;

export const ErrorText = ({ children }: { children?: string | null }) =>
  children ? (
    <Text style={s.error} accessibilityRole="alert">
      {children}
    </Text>
  ) : null;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  // Soft purple light at the top, like the demo (see GLOW).
  glow: { position: "absolute", top: -320, alignSelf: "center", width: 760, height: 580 },
  content: { flexGrow: 1, padding: 20, paddingBottom: 48 },
  center: { justifyContent: "center" },
  column: { width: "100%", maxWidth: 520, alignSelf: "center", gap: 16 },
  title: { color: colors.text, fontSize: 30, fontFamily: fonts.black, textAlign: "center", lineHeight: 36 },
  muted: { color: colors.muted, fontSize: 15, fontFamily: fonts.semibold, textAlign: "center", lineHeight: 21 },
  btn: {
    backgroundColor: colors.accentStrong,
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  btnGhost: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.border },
  btnRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  heading: { color: colors.text, fontSize: 17, fontFamily: fonts.extrabold },
  body: { color: colors.text, fontSize: 15, lineHeight: 22, opacity: 0.92, fontFamily: fonts.regular },
  btnText: { color: colors.text, fontSize: 17, fontFamily: fonts.extrabold },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.accentStrong, borderColor: colors.accent },
  chipText: { color: colors.text, fontFamily: fonts.bold },
  label: { color: colors.muted, fontSize: 13, fontFamily: fonts.bold },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    color: colors.text,
    padding: 14,
    fontSize: 16,
    fontFamily: fonts.semibold,
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 16,
    gap: 12,
  },
  error: { color: "#FF8A93", textAlign: "center", fontFamily: fonts.bold },
});
