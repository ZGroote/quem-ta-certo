import { forwardRef, type ComponentRef, type Ref } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, radius } from "@/lib/theme";
import type { PublicCase } from "@/lib/types";

const VerdictCard = forwardRef<View, { c: PublicCase }>(function VerdictCard({ c }, ref) {
  const pctA = Math.max(0, Math.min(100, Math.round(c.verdict?.pctA ?? 50)));
  const pctB = 100 - pctA;
  const frase = c.verdict?.frase ?? "";

  return (
    <View ref={ref as Ref<ComponentRef<typeof View>>} collapsable={false} style={s.card}>
      <View pointerEvents="none" style={s.glowTop} />
      <View pointerEvents="none" style={s.glowBottom} />

      <View style={s.header}>
        <Text style={s.brand}>⚖️ Quem Tá Certo?</Text>
        <View style={s.badge}>
          <Text style={s.badgeText}>JULGAMENTO CONCLUÍDO</Text>
        </View>
      </View>

      <View style={s.body}>
        <Text style={s.title} numberOfLines={3}>
          {c.title}
        </Text>

        <View style={s.scoreBlock}>
          <View style={s.scoreRow}>
            <Text style={[s.sideLabel, s.sideA]} numberOfLines={1}>
              {c.nameA} {pctA}%
            </Text>
            <Text style={s.vs}>×</Text>
            <Text style={[s.sideLabel, s.sideB]} numberOfLines={1}>
              {c.nameB} {pctB}%
            </Text>
          </View>

          <View style={s.barTrack}>
            {pctA > 0 ? <View style={[s.barFillA, { flex: pctA }]} /> : null}
            {pctB > 0 ? <View style={[s.barFillB, { flex: pctB }]} /> : null}
          </View>
        </View>

        {frase ? (
          <Text style={s.quote}>“{frase}”</Text>
        ) : null}
      </View>

      <View style={s.footer}>
        <Text style={s.footerText}>Descubra quem tá certo</Text>
      </View>
    </View>
  );
});

export default VerdictCard;

const s = StyleSheet.create({
  card: {
    width: "100%",
    maxWidth: 360,
    aspectRatio: 9 / 16,
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    justifyContent: "space-between",
    alignSelf: "center",
    overflow: "hidden",
  },
  glowTop: {
    position: "absolute",
    top: -40,
    alignSelf: "center",
    width: 160,
    height: 40,
    borderRadius: 80,
    backgroundColor: colors.glow,
    boxShadow: `0 0 120px 110px ${colors.glow}`,
  },
  glowBottom: {
    position: "absolute",
    bottom: -30,
    alignSelf: "center",
    width: 120,
    height: 30,
    borderRadius: 60,
    backgroundColor: colors.glow,
    opacity: 0.6,
    boxShadow: `0 0 100px 80px ${colors.glow}`,
  },
  header: {
    alignItems: "center",
    gap: 14,
  },
  brand: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  badge: {
    borderWidth: 1.5,
    borderColor: colors.sideA,
    backgroundColor: "rgba(34, 160, 75, 0.14)",
    borderRadius: radius.pill,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  badgeText: {
    color: colors.sideA,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  body: {
    gap: 24,
    alignItems: "center",
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
    lineHeight: 30,
  },
  scoreBlock: {
    width: "100%",
    gap: 10,
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sideLabel: {
    fontSize: 16,
    fontWeight: "800",
    flexShrink: 1,
  },
  sideA: {
    color: colors.sideA,
  },
  sideB: {
    color: colors.sideB,
    textAlign: "right",
  },
  vs: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: "700",
  },
  barTrack: {
    width: "100%",
    height: 16,
    borderRadius: radius.pill,
    overflow: "hidden",
    flexDirection: "row",
    backgroundColor: colors.card,
  },
  barFillA: {
    height: "100%",
    backgroundColor: colors.sideA,
  },
  barFillB: {
    height: "100%",
    backgroundColor: colors.sideB,
  },
  quote: {
    color: colors.accent,
    fontSize: 19,
    fontWeight: "700",
    fontStyle: "italic",
    textAlign: "center",
    lineHeight: 26,
    paddingHorizontal: 4,
  },
  footer: {
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: "600",
  },
});
