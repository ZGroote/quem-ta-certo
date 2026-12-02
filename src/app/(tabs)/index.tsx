import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import type { GenerateMetadataFunction } from "expo-server";
import { router, type Href } from "expo-router";
import { FadeIn, SectionLabel } from "@/components/motion";
import { Button, Muted, Screen, Title } from "@/components/ui";
import { fetchPublic } from "@/lib/api";
import { siteMeta } from "@/lib/meta";
import { useNotifications } from "@/lib/notifications";
import { Judge } from "@/components/Mascots";
import { colors, fonts, radius } from "@/lib/theme";
import type { CaseSummary } from "@/lib/types";

const native = Platform.OS !== "web";

const BUBBLES = [
  { side: "A" as const, text: "Foi só uma fatia!", delay: 300 },
  { side: "B" as const, text: "Eram três!", delay: 900 },
  { side: "A" as const, text: "Você sempre faz isso!", delay: 1500 },
];

const STEPS = [
  { emoji: "✍️", title: "Conte sua versão" },
  { emoji: "🔗", title: "Mande o link pro outro lado" },
  { emoji: "⚖️", title: "A IA dá o veredito" },
];

function ChatBubble({ side, text, delay }: { side: "A" | "B"; text: string; delay: number }) {
  const x = useRef(new Animated.Value(side === "A" ? -20 : 20)).current;
  useEffect(() => {
    Animated.timing(x, {
      toValue: 0,
      duration: 420,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: native,
    }).start();
  }, [delay, x]);

  return (
    <FadeIn delay={delay} from={6}>
      <Animated.View
        style={[s.bubble, side === "A" ? s.bubbleA : s.bubbleB, { transform: [{ translateX: x }] }]}
      >
        <Text style={s.bubbleText}>{text}</Text>
      </Animated.View>
    </FadeIn>
  );
}

export default function HomeScreen() {
  const floatY = useRef(new Animated.Value(0)).current;
  const [trending, setTrending] = useState<CaseSummary[]>([]);
  const { items } = useNotifications();
  const unreadNotice = items.find((n) => !n.read && n.caseId);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: -6,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: native,
        }),
        Animated.timing(floatY, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: native,
        }),
      ]),
      { iterations: native ? -1 : 3 }, // web has no native driver: don't run JS every frame forever
    );
    loop.start();
    return () => loop.stop();
  }, [floatY]);

  useEffect(() => {
    let active = true;
    fetchPublic("engracados")
      .then((r) => {
        if (active) setTrending(r.cases.slice(0, 3));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <Screen>
      {unreadNotice ? (
        <FadeIn>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/caso/${unreadNotice.caseId}` as Href)}
            style={({ pressed }) => [s.noticeBanner, pressed && { opacity: 0.75 }]}
          >
            <Text style={s.noticeTitle} numberOfLines={1}>
              {`⚖️ ${unreadNotice.title}`}
            </Text>
            <Text style={s.noticeAction}>Ver veredito ›</Text>
          </Pressable>
        </FadeIn>
      ) : null}

      <View style={s.hero}>
        <Animated.View style={{ transform: [{ translateY: floatY }] }} accessibilityLabel="Juiz mascote com martelo">
          <Judge full size={96} />
        </Animated.View>
        <Title accent="Certo?">Quem Tá</Title>
        <Muted>Você discute. A gente julga.</Muted>
      </View>

      <View style={s.chat}>
        {BUBBLES.map((b, i) => (
          <ChatBubble key={i} side={b.side} text={b.text} delay={b.delay} />
        ))}
      </View>

      <Text style={s.tagline}>
        Toda treta tem <Text style={s.taglineAccent}>dois lados.</Text>
      </Text>

      <Button label="Abrir uma treta" onPress={() => router.push("/novo" as Href)} />

      <View style={s.section}>
        <SectionLabel>Como funciona</SectionLabel>
        <View style={s.stepsList}>
          {STEPS.map((step, i) => (
            <FadeIn key={step.title} delay={1800 + i * 120} style={{ flex: 1 }}>
              <View style={s.stepCard} accessible accessibilityLabel={`Passo ${i + 1}: ${step.title}`}>
                <Text style={s.stepEmoji}>{step.emoji}</Text>
                <Text style={s.stepTitle}>{step.title}</Text>
              </View>
            </FadeIn>
          ))}
        </View>
      </View>

      {/* one line, so the home fits on one screen without scrolling (user preference) */}
      {!unreadNotice && trending[0] ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push(`/caso/${trending[0].id}` as Href)}
          style={({ pressed }) => [s.trending, pressed && { opacity: 0.7 }]}
        >
          <Text style={s.trendingLabel}>🔥 EM ALTA</Text>
          <Text style={s.trendingTitle} numberOfLines={1}>
            {trending[0].title}
          </Text>
          <Text style={s.trendingArrow}>›</Text>
        </Pressable>
      ) : null}

      <Text style={s.footer}>
        Julgamentos fictícios, gerados por IA, só para entretenimento. Um produto DRTechnology
      </Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  noticeBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  noticeTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontFamily: fonts.extrabold,
  },
  noticeAction: {
    color: colors.accent,
    fontSize: 14,
    fontFamily: fonts.black,
  },
  hero: {
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  scale: {
    fontSize: 60,
    lineHeight: 70,
  },
  chat: {
    gap: 10,
    marginVertical: 4,
  },
  bubble: {
    maxWidth: "82%",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
  },
  bubbleA: {
    alignSelf: "flex-start",
    backgroundColor: colors.sideA,
    borderBottomLeftRadius: 6,
  },
  bubbleB: {
    alignSelf: "flex-end",
    backgroundColor: colors.sideB,
    borderBottomRightRadius: 6,
  },
  bubbleText: {
    color: colors.text,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  tagline: {
    color: colors.text,
    fontSize: 20,
    fontFamily: fonts.extrabold,
    textAlign: "center",
    marginVertical: 4,
  },
  taglineAccent: {
    color: colors.accent,
    fontFamily: fonts.black,
  },
  section: {
    gap: 12,
    marginTop: 8,
  },
  stepsList: { flexDirection: "row", gap: 8 },
  stepCard: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  stepEmoji: { fontSize: 22 },
  stepTitle: { color: colors.text, fontSize: 12, lineHeight: 16, fontFamily: fonts.extrabold, textAlign: "center" },
  trending: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
  },
  trendingLabel: { color: colors.sideA, fontFamily: fonts.black, fontSize: 11, letterSpacing: 1 },
  trendingTitle: { flex: 1, color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
  trendingArrow: { color: colors.muted, fontFamily: fonts.black, fontSize: 20 },
  footer: {
    color: colors.muted,
    fontSize: 12,
    fontFamily: fonts.semibold,
    textAlign: "center",
    marginTop: 12,
    lineHeight: 18,
  },
});

export const generateMetadata: GenerateMetadataFunction = (request) => siteMeta(request);
