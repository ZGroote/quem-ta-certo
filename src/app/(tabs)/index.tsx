import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import type { GenerateMetadataFunction } from "expo-server";
import { router, type Href } from "expo-router";
import CaseListItem from "@/components/CaseListItem";
import { FadeIn, SectionLabel } from "@/components/motion";
import { Button, Muted, Screen, Title } from "@/components/ui";
import { fetchPublic } from "@/lib/api";
import { siteMeta } from "@/lib/meta";
import { useNotifications } from "@/lib/notifications";
import { colors, fonts, radius } from "@/lib/theme";
import type { CaseSummary } from "@/lib/types";

const native = Platform.OS !== "web";

const BUBBLES = [
  { side: "A" as const, text: "Foi só uma fatia!", delay: 300 },
  { side: "B" as const, text: "Eram três!", delay: 900 },
  { side: "A" as const, text: "Você sempre faz isso!", delay: 1500 },
];

const STEPS = [
  { emoji: "1️⃣", title: "Conte sua versão", desc: "Explique a treta do seu jeito em segundos." },
  { emoji: "2️⃣", title: "Mande o link pro outro lado", desc: "A outra pessoa conta a versão dela." },
  { emoji: "3️⃣", title: "A IA dá o veredito", desc: "Placar, sentença e card pronto pros Stories." },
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
        <Animated.Text
          style={[s.scale, { transform: [{ translateY: floatY }] }]}
          accessibilityLabel="Balança da justiça"
        >
          ⚖️
        </Animated.Text>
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

      <Button label="⚖️ Abrir meu caso" onPress={() => router.push("/novo" as Href)} />

      <View style={s.section}>
        <SectionLabel>Como funciona</SectionLabel>
        <View style={s.stepsList}>
          {STEPS.map((step, i) => (
            <FadeIn key={step.title} delay={i * 80}>
              <View style={s.stepCard}>
                <Text style={s.stepEmoji} accessibilityLabel={step.title}>
                  {step.emoji}
                </Text>
                <View style={s.stepBody}>
                  <Text style={s.stepTitle}>{step.title}</Text>
                  <Text style={s.stepDesc}>{step.desc}</Text>
                </View>
              </View>
            </FadeIn>
          ))}
        </View>
      </View>

      {!unreadNotice && trending.length > 0 ? (
        <View style={s.section}>
          <SectionLabel>Em alta no Tribunal 🏛️</SectionLabel>
          <View style={s.trendingList}>
            {trending.map((c, i) => (
              <FadeIn key={c.id} delay={i * 80}>
                <CaseListItem c={c} href={`/caso/${c.id}`} rank={i + 1} />
              </FadeIn>
            ))}
          </View>
        </View>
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
    backgroundColor: "rgba(176, 124, 255, 0.16)",
    borderWidth: 1,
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
  stepsList: {
    gap: 10,
  },
  stepCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  stepEmoji: {
    fontSize: 24,
  },
  stepBody: {
    flex: 1,
    gap: 2,
  },
  stepTitle: {
    color: colors.text,
    fontSize: 15,
    fontFamily: fonts.extrabold,
  },
  stepDesc: {
    color: colors.muted,
    fontSize: 13,
    fontFamily: fonts.semibold,
    lineHeight: 18,
  },
  trendingList: {
    gap: 12,
  },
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
