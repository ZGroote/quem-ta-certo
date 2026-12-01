import { Pressable, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { Body, Card, Muted } from "@/components/ui";
import { FadeIn, Pill, SplitBar } from "@/components/motion";
import { CATEGORY_EMOJI, type CaseSummary, type Role } from "@/lib/types";
import { colors, fonts } from "@/lib/theme";

export default function CaseListItem({
  c,
  href,
  rank,
  role,
}: {
  c: CaseSummary;
  href: string;
  rank?: number;
  role?: Role;
}) {
  const medals = ["🥇", "🥈", "🥉"];
  const won = c.pctA !== null && (role === "a" ? c.pctA > 50 : c.pctA < 50);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Abrir ${c.title}`}
      onPress={() => router.push(href as Href)}
    >
      <FadeIn>
        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
              {rank ? (
                <Text style={{ fontFamily: fonts.extrabold, fontSize: 16, color: colors.accent }}>
                  {rank <= 3 ? medals[rank - 1] : `#${rank}`}
                </Text>
              ) : null}
              <Pill label={`${CATEGORY_EMOJI[c.category]} ${c.category}`} />
            </View>
            <Pill
              label={c.status === "aguardando" ? "Aguardando resposta" : "Julgado"}
              tone={c.status === "aguardando" ? "warning" : "success"}
            />
          </View>
          <Body>
            <Text
              numberOfLines={2}
              style={{ fontFamily: fonts.extrabold, fontSize: 17, color: colors.text, lineHeight: 23 }}
            >
              {c.title}
            </Text>
          </Body>
          <Muted>
            {c.nameA} x {c.nameB}
          </Muted>
          {c.pctA !== null && (
            <>
              <SplitBar nameA={c.nameA} nameB={c.nameB} pctA={c.pctA} height={8} labels />
              <Text
                numberOfLines={2}
                style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.accent, fontStyle: "italic" }}
              >
                {c.frase ? `“${c.frase}”` : ""}
              </Text>
            </>
          )}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
            <Muted>😂 {c.funnyCount}</Muted>
            {c.votesA + c.votesB > 0 && <Muted>{c.votesA + c.votesB} votos</Muted>}
            {role && c.status === "julgado" && c.pctA !== null && (
              <Pill label={won ? "Você ganhou" : "Você perdeu"} tone={won ? "success" : "danger"} />
            )}
          </View>
        </Card>
      </FadeIn>
    </Pressable>
  );
}
