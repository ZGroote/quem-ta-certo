import { forwardRef, type ComponentRef, type Ref } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { SplitBar } from "@/components/motion";
import { Judge } from "@/components/Mascots";
import { colors, fonts, radius } from "@/lib/theme";
import type { PublicCase } from "@/lib/types";

// Poster sunburst behind everything (SVG, so the share capture gets it as-is).
const RAYS = Array.from({ length: 16 }, (_, i) => {
  const a = (i * Math.PI) / 8, b = a + Math.PI / 16, R = 900;
  return `M180 300 L${180 + R * Math.cos(a)} ${300 + R * Math.sin(a)} L${180 + R * Math.cos(b)} ${300 + R * Math.sin(b)} Z`;
}).join(" ");

// 9:16 share card. `animate` reveals the score (bar fills, % counts up); it finishes before anyone can tap Share.
const VerdictCard = forwardRef<View, { c: PublicCase; animate?: boolean }>(function VerdictCard(
  { c, animate = false },
  ref,
) {
  const pctA = Math.max(0, Math.min(100, Math.round(c.verdict?.pctA ?? 50)));
  const frase = c.verdict?.frase ?? "";

  return (
    <View ref={ref as Ref<ComponentRef<typeof View>>} collapsable={false} style={s.card}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice">
        <Path d={RAYS} fill="#FFE58A" />
      </Svg>

      <View style={s.tag}>
        <Text style={s.tagText}>CASO Nº {c.id.slice(0, 6).toUpperCase()} · JULGADO</Text>
      </View>

      {/* wrapped: on web a bare <svg> is static and would paint under the absolute rays */}
      <View>
        <Judge judge={c.judge} size={120} />
      </View>

      <View style={s.banner}>
        <Text style={s.bannerText}>Temos um veredito!</Text>
      </View>

      <View style={s.box}>
        <Text style={s.title} numberOfLines={3}>
          {c.title}
        </Text>
        <SplitBar nameA={c.nameA} nameB={c.nameB} pctA={pctA} animate={animate} height={16} />
        {frase ? <Text style={s.quote}>“{frase}”</Text> : null}
      </View>

      <Text style={s.brand}>Quem tá certo?</Text>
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
    borderWidth: 3,
    borderColor: colors.border,
    padding: 20,
    alignItems: "center",
    justifyContent: "space-between",
    alignSelf: "center",
    overflow: "hidden",
  },
  tag: { backgroundColor: colors.card, borderWidth: 2, borderColor: colors.border, paddingVertical: 4, paddingHorizontal: 10 },
  tagText: { fontFamily: fonts.mono, fontSize: 11, color: colors.text },
  banner: {
    backgroundColor: colors.accentStrong,
    paddingVertical: 10,
    paddingHorizontal: 18,
    transform: [{ rotate: "-3deg" }],
    alignSelf: "stretch",
  },
  bannerText: { color: colors.card, fontFamily: fonts.black, fontSize: 24, textTransform: "uppercase", textAlign: "center" },
  box: {
    alignSelf: "stretch",
    backgroundColor: colors.card,
    borderWidth: 2.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
    gap: 12,
  },
  title: { color: colors.text, fontSize: 17, fontFamily: fonts.bold, textAlign: "center" },
  quote: { color: colors.text, fontSize: 15, fontFamily: fonts.semibold, fontStyle: "italic", textAlign: "center", lineHeight: 21 },
  brand: { color: colors.text, fontFamily: fonts.black, fontSize: 20, textTransform: "uppercase" },
});
