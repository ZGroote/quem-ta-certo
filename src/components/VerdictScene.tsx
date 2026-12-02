// Animated verdict: the two characters react to the % and the pair can trigger a special interaction.
// Fully deterministic from data the verdict already has (no extra AI call). Sensitive cases stay still.
import { useEffect, useState } from "react";
import { Animated, Platform, StyleSheet, Text, View } from "react-native";
import { Character, Judge, type Mood } from "@/components/Mascots";
import { colors, fonts, hardShadow, radius } from "@/lib/theme";
import { CHARACTERS, type CharacterId, type PublicCase } from "@/lib/types";

type Motion = "legend" | "jump" | "hop" | "sway" | "droop" | "shake" | "fall" | "copyfall" | "none";

export function reaction(pct: number): { mood: Mood; motion: Motion; label: string } {
  if (pct >= 90) return { mood: "ecstatic", motion: "legend", label: "Vitória perfeita" };
  if (pct >= 66) return { mood: "ecstatic", motion: "jump", label: "Grande vitória" };
  if (pct > 50) return { mood: "happy", motion: "hop", label: "Vitória apertada" };
  if (pct === 50) return { mood: "meh", motion: "sway", label: "Empate técnico" };
  if (pct > 34) return { mood: "sad", motion: "droop", label: "Derrota apertada" };
  if (pct > 10) return { mood: "sad", motion: "shake", label: "Grande derrota" };
  return { mood: "crushed", motion: "fall", label: "Humilhação cômica" };
}

// Special pairs (order-independent). Same character = "Duelo de gêmeos" unless listed.
const COMBOS: Record<string, string> = {
  "malandro|malandro": "Duelo de dança",
  "esquentado|santinho": "Cabo de guerra: auréola × chifres",
  "emocionado|tantofaz": "Um chora enquanto o outro cochila",
  "deboa|esquentado": "Um protesta, o outro só põe os óculos",
  "malandro|santinho": "Tentativa frustrada de subornar o juiz",
  "emocionado|emocionado": "Os dois choram, independente do resultado",
};
export const comboOf = (a: CharacterId, b: CharacterId) =>
  COMBOS[[a, b].sort().join("|")] ?? (a === b ? "Duelo de gêmeos" : null);

const native = Platform.OS !== "web";
const t = (v: Animated.Value, to: number, ms: number) => Animated.timing(v, { toValue: to, duration: ms, useNativeDriver: native });
// web runs Animated on JS every frame, so loops are short there (perf)
const loop = (a: Animated.CompositeAnimation, n: number) => Animated.loop(a, { iterations: native ? n : Math.min(n, 3) });

function Avatar({ id, mood, motion, flip, delay }: { id: CharacterId; mood: Mood; motion: Motion; flip?: boolean; delay: number }) {
  const [y] = useState(() => new Animated.Value(0));
  const [x] = useState(() => new Animated.Value(0));
  const [r] = useState(() => new Animated.Value(0));
  const dir = flip ? -1 : 1;

  useEffect(() => {
    const hop = (h: number, ms: number) => Animated.sequence([t(y, -h, ms), t(y, 0, ms)]);
    const fall = Animated.parallel([t(r, -85 * dir, 500), t(y, 26, 500)]);
    const anims: Record<Motion, Animated.CompositeAnimation | null> = {
      legend: Animated.parallel([loop(hop(30, 220), 4), Animated.sequence([Animated.delay(440), t(r, 360 * dir, 600)])]),
      jump: loop(hop(22, 220), 3),
      hop: loop(hop(10, 180), 2),
      sway: loop(Animated.sequence([t(r, -7, 300), t(r, 7, 300), t(r, 0, 300)]), 2),
      droop: Animated.parallel([t(y, 8, 600), t(r, 5 * dir, 600)]),
      shake: loop(Animated.sequence([t(x, -6, 60), t(x, 6, 60), t(x, 0, 60)]), 5),
      fall,
      copyfall: Animated.sequence([loop(hop(16, 200), 2), fall]), // tries to copy the winner's dance, trips
      none: null,
    };
    const a = anims[motion];
    if (!a) return;
    const run = Animated.sequence([Animated.delay(delay), a]);
    run.start();
    return () => run.stop();
  }, [motion, delay, dir, r, x, y]);

  const rotate = r.interpolate({ inputRange: [-360, 360], outputRange: ["-360deg", "360deg"] });
  return (
    <Animated.View style={{ transform: [{ translateX: x }, { translateY: y }, { rotate }] }}>
      <Character id={id} mood={mood} flip={flip} size={96} />
    </Animated.View>
  );
}

export default function VerdictScene({ c }: { c: PublicCase }) {
  if (!c.verdict) return null;
  const pctA = Math.max(0, Math.min(100, Math.round(c.verdict.pctA)));
  const a = c.charA ?? "deboa";
  const b = c.charB ?? "tantofaz";
  const calm = c.verdict.moderacao === "sensivel" || c.verdict.moderacao === "bloquear";
  let ra = reaction(pctA);
  let rb = reaction(100 - pctA);
  const combo = calm ? null : comboOf(a, b);

  if (a === "emocionado" && b === "emocionado") {
    ra = { ...ra, mood: "sad" };
    rb = { ...rb, mood: "sad" };
  } else if (a === b && pctA !== 50) {
    // twins: the loser tries to copy the winner's dance and falls
    if (pctA > 50) rb = { ...rb, mood: "crushed", motion: "copyfall" };
    else ra = { ...ra, mood: "crushed", motion: "copyfall" };
  }
  if (calm) {
    ra = { ...ra, mood: "idle", motion: "none" };
    rb = { ...rb, mood: "idle", motion: "none" };
  }
  const name = (id: CharacterId) => CHARACTERS.find((x) => x.id === id)?.label ?? id;

  return (
    <View style={s.box} accessible accessibilityLabel={`${c.nameA} (${name(a)}): ${ra.label}. ${c.nameB} (${name(b)}): ${rb.label}.`}>
      <View style={s.judge}>
        <Judge judge={c.judge} size={64} />
      </View>
      <View style={s.stage}>
        {[
          { id: a, r: ra, n: c.nameA, p: pctA, color: colors.sideA, flip: false },
          { id: b, r: rb, n: c.nameB, p: 100 - pctA, color: colors.sideB, flip: true },
        ].map((side, i) => (
          <View key={i} style={s.side}>
            <Avatar id={side.id} mood={side.r.mood} motion={side.r.motion} flip={side.flip} delay={400 + i * 150} />
            <Text style={[s.pct, { color: side.color }]}>{side.p}%</Text>
            <Text style={s.name} numberOfLines={1}>{side.n}</Text>
            {!calm && <Text style={s.label}>{side.r.label}</Text>}
          </View>
        ))}
      </View>
      {combo && (
        <View style={s.combo}>
          <Text style={s.comboText}>★ {combo}</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    backgroundColor: colors.card,
    borderWidth: 2.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    boxShadow: hardShadow(),
    paddingTop: 12,
    paddingBottom: 14,
    paddingHorizontal: 12,
    alignItems: "center",
    gap: 6,
    overflow: "hidden",
  },
  judge: { marginBottom: -8 },
  stage: { flexDirection: "row", justifyContent: "space-around", alignSelf: "stretch" },
  side: { alignItems: "center", flex: 1, gap: 2 },
  pct: { fontFamily: fonts.black, fontSize: 26, marginTop: 4 },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  label: { fontFamily: fonts.mono, fontSize: 11, color: colors.muted, textTransform: "uppercase" },
  combo: {
    backgroundColor: colors.accentStrong,
    borderRadius: radius.pill,
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginTop: 4,
  },
  comboText: { color: colors.bg, fontFamily: fonts.mono, fontSize: 12, textTransform: "uppercase" },
});
