import { forwardRef, type ComponentRef, type Ref } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { SplitBar } from "@/components/motion";
import { GLOW } from "@/components/ui";
import { colors, fonts, radius } from "@/lib/theme";
import type { PublicCase } from "@/lib/types";

// `animate` reveals the score (bar fills, % counts up); it finishes before anyone can tap Share, so the image is final.
const VerdictCard = forwardRef<View, { c: PublicCase; animate?: boolean }>(function VerdictCard(
  { c, animate = false },
  ref,
) {
  const pctA = Math.max(0, Math.min(100, Math.round(c.verdict?.pctA ?? 50)));
  const frase = c.verdict?.frase ?? "";

  return (
    <View ref={ref as Ref<ComponentRef<typeof View>>} collapsable={false} style={s.card}>
      <Image source={GLOW} pointerEvents="none" style={s.glowTop} />
      <Image source={GLOW} pointerEvents="none" style={s.glowBottom} />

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
          <SplitBar nameA={c.nameA} nameB={c.nameB} pctA={pctA} animate={animate} height={16} />
        </View>

        {frase ? <Text style={s.quote}>“{frase}”</Text> : null}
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
  // soft purple light: pre-blurred PNG (cheap to paint, and html2canvas/view-shot capture it as-is)
  glowTop: { position: "absolute", top: -270, alignSelf: "center", width: 620, height: 500 },
  glowBottom: { position: "absolute", bottom: -210, alignSelf: "center", width: 480, height: 390, opacity: 0.6 },
  header: {
    alignItems: "center",
    gap: 12,
  },
  brand: {
    color: colors.text,
    fontSize: 20,
    fontFamily: fonts.black,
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
    fontFamily: fonts.extrabold,
    letterSpacing: 1.2,
  },
  body: {
    gap: 24,
    alignItems: "center",
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontFamily: fonts.black,
    textAlign: "center",
    lineHeight: 30,
  },
  scoreBlock: {
    width: "100%",
  },
  quote: {
    color: colors.accent,
    fontSize: 19,
    fontFamily: fonts.extrabold,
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
    fontFamily: fonts.bold,
  },
});
