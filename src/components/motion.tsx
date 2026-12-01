// Shared animated pieces (React Native Animated: works on iOS, Android and web, no extra dependency).
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { colors, fonts, radius } from "@/lib/theme";
import AdSlot from "./AdSlot";

const native = Platform.OS !== "web"; // native driver isn't available on web

// Fades + slides children in. Use `delay` to stagger lists (e.g. i * 120).
export function FadeIn({
  children,
  delay = 0,
  from = 12,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  from?: number;
  style?: ViewStyle;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 420,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: native,
    }).start();
  }, []);
  return (
    <Animated.View
      style={[
        style,
        { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

// Counts from 0 to `value` once (for the % reveal).
function useCountUp(value: number, duration: number, enabled: boolean) {
  const [n, setN] = useState(enabled ? 0 : value);
  useEffect(() => {
    if (!enabled) return setN(value);
    const v = new Animated.Value(0);
    const id = v.addListener(({ value: x }) => setN(Math.round(x)));
    Animated.timing(v, { toValue: value, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, [value, enabled]);
  return n;
}

// Two-sided score bar: names + % on top, green/red bar below. `animate` fills it from 50/50 and counts the %.
export function SplitBar({
  nameA,
  nameB,
  pctA,
  animate = false,
  height = 12,
  labels = true,
}: {
  nameA: string;
  nameB: string;
  pctA: number;
  animate?: boolean;
  height?: number;
  labels?: boolean;
}) {
  const shown = useCountUp(pctA, 1100, animate);
  const w = useRef(new Animated.Value(animate ? 50 : pctA)).current;
  useEffect(() => {
    Animated.timing(w, {
      toValue: pctA,
      duration: animate ? 1100 : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [pctA]);
  return (
    <View style={{ gap: 8 }} accessible accessibilityLabel={`${nameA} ${pctA}%, ${nameB} ${100 - pctA}%`}>
      {labels ? (
        <View style={s.row}>
          <Text style={[s.name, { color: colors.sideA }]} numberOfLines={1}>
            {nameA} {shown}%
          </Text>
          <Text style={[s.name, { color: colors.sideB, textAlign: "right" }]} numberOfLines={1}>
            {100 - shown}% {nameB}
          </Text>
        </View>
      ) : null}
      <View style={[s.track, { height, borderRadius: height }]}>
        <Animated.View
          style={{
            width: w.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] }),
            backgroundColor: colors.sideA,
          }}
        />
        <View style={{ flex: 1, backgroundColor: colors.sideB }} />
      </View>
    </View>
  );
}

// Small status tag.
const TONES = {
  accent: { bg: "rgba(176,124,255,0.16)", fg: colors.accent },
  success: { bg: "rgba(34,160,75,0.16)", fg: "#4ADE80" },
  warning: { bg: "rgba(250,204,21,0.14)", fg: "#FACC15" },
  danger: { bg: "rgba(200,52,63,0.18)", fg: "#FF8A93" },
  muted: { bg: "rgba(154,147,168,0.14)", fg: colors.muted },
};
export function Pill({ label, tone = "accent" }: { label: string; tone?: keyof typeof TONES }) {
  const t = TONES[tone];
  return (
    <View style={[s.pill, { backgroundColor: t.bg }]}>
      <Text style={[s.pillText, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

// Left-aligned section title (uppercase, small), for grouping content inside screens.
export const SectionLabel = ({ children }: { children: string }) => (
  <Text style={s.section} accessibilityRole="header">
    {children.toUpperCase()}
  </Text>
);

// Full-screen suspense while the AI judges: the gavel strikes and the phrases rotate (from the demo video).
const PHRASES = [
  "Analisando os autos...",
  "Ouvindo as testemunhas...",
  "Consultando a jurisprudência da sogra...",
  "Pesando os dois lados...",
  "Preparando o veredito...",
];
export function JudgingOverlay({ visible }: { visible: boolean }) {
  const swing = useRef(new Animated.Value(0)).current;
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(swing, { toValue: 1, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: native }),
        Animated.timing(swing, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.back(2)),
          useNativeDriver: native,
        }),
        Animated.delay(380),
      ]),
    );
    loop.start();
    const t = setInterval(() => setI((x) => (x + 1) % PHRASES.length), 1800);
    return () => {
      loop.stop();
      clearInterval(t);
    };
  }, [visible]);
  if (!visible) return null;
  const rotate = swing.interpolate({ inputRange: [0, 1], outputRange: ["-35deg", "20deg"] });
  return (
    <View style={s.overlay} accessibilityLiveRegion="polite" accessibilityLabel={PHRASES[i]}>
      <Animated.Text style={[s.gavel, { transform: [{ rotate }] }]}>🔨</Animated.Text>
      <Text style={s.phrase}>{PHRASES[i]}</Text>
      <Text style={s.hint}>O juiz leva uns segundinhos.</Text>
      <View style={{ width: "100%", maxWidth: 360, marginTop: 12 }}>
        <AdSlot placement="julgando" />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  name: { fontFamily: fonts.extrabold, fontSize: 15, flexShrink: 1 },
  track: { flexDirection: "row", overflow: "hidden", backgroundColor: colors.border },
  pill: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  pillText: { fontFamily: fonts.extrabold, fontSize: 12, letterSpacing: 0.3 },
  section: { color: colors.muted, fontFamily: fonts.extrabold, fontSize: 12, letterSpacing: 1.2, marginTop: 8 },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    backgroundColor: "rgba(14,11,22,0.96)",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    padding: 24,
  },
  gavel: { fontSize: 84, transformOrigin: "80% 80%" },
  phrase: { color: colors.text, fontFamily: fonts.black, fontSize: 22, textAlign: "center" },
  hint: { color: colors.muted, fontFamily: fonts.semibold, fontSize: 14 },
});
