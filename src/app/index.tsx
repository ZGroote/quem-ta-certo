import type { GenerateMetadataFunction } from "expo-server";
import { siteMeta } from "@/lib/meta";
import { StyleSheet, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { Button, Muted, Screen, Title } from "@/components/ui";
import { useSession } from "@/lib/auth";
import { colors, radius } from "@/lib/theme";

const BUBBLES = [
  { side: "A" as const, text: "Foi só uma fatia!" },
  { side: "B" as const, text: "Eram três!" },
  { side: "A" as const, text: "Você sempre faz isso!" },
];

export default function HomeScreen() {
  const { session } = useSession();

  return (
    <Screen center>
      <View style={s.hero}>
        <Text style={s.scale} accessibilityElementsHidden>
          ⚖️
        </Text>
        <Title accent="Certo?">Quem Tá</Title>
        <Muted>Você discute. A gente julga.</Muted>
      </View>

      <View style={s.chat}>
        {BUBBLES.map((b, i) => (
          <View key={i} style={[s.bubble, b.side === "A" ? s.bubbleA : s.bubbleB]}>
            <Text style={s.bubbleText}>{b.text}</Text>
          </View>
        ))}
      </View>

      <Text style={s.tagline}>
        Toda treta tem <Text style={s.taglineAccent}>dois lados.</Text>
      </Text>

      <Button label="⚖️ Abrir meu caso" onPress={() => router.push("/novo" as Href)} />

      <View style={s.navRow}>
        <View style={s.navBtn}>
          <Button label="🏛️ Tribunal do Povo" variant="ghost" onPress={() => router.push("/publicos" as Href)} />
        </View>
        <View style={s.navBtn}>
          <Button label="📜 Meus casos" variant="ghost" onPress={() => router.push("/historico" as Href)} />
        </View>
        <View style={s.navBtn}>
          <Button
            label={session ? "👤 Perfil" : "🔑 Entrar"}
            variant="ghost"
            onPress={() => router.push((session ? "/perfil" : "/entrar") as Href)}
          />
        </View>
      </View>

      <Text style={s.footer}>
        Julgamentos fictícios, gerados por IA, só para entretenimento. Um produto DRTechnology
      </Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: {
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  scale: {
    fontSize: 64,
    lineHeight: 74,
  },
  chat: {
    gap: 10,
    marginVertical: 8,
  },
  bubble: {
    maxWidth: "80%",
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
    fontWeight: "600",
  },
  tagline: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    marginVertical: 8,
  },
  taglineAccent: {
    color: colors.accent,
  },
  navRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  navBtn: {
    flex: 1,
    minWidth: 140,
  },
  footer: {
    color: colors.muted,
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 18,
  },
});

export const generateMetadata: GenerateMetadataFunction = (request) => siteMeta(request);
