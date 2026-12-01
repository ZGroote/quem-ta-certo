import { Pressable, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { Body, Card, Muted } from "@/components/ui";
import { colors } from "@/lib/theme";
import type { CaseSummary } from "@/lib/types";

export default function CaseListItem({ c, href, rank }: { c: CaseSummary; href: string; rank?: number }) {
  const total = c.votesA + c.votesB;
  return (
    <Pressable accessibilityRole="link" onPress={() => router.push(href as Href)}>
      <Card>
        {rank ? <Muted>#{rank}</Muted> : null}
        <Body>{c.title}</Body>
        <Muted>
          {c.nameA} x {c.nameB} · {c.category}
        </Muted>
        {c.pctA !== null ? (
          <>
            <View style={{ height: 8, flexDirection: "row", borderRadius: 8, overflow: "hidden" }}>
              <View style={{ width: `${c.pctA}%`, backgroundColor: colors.sideA }} />
              <View style={{ flex: 1, backgroundColor: colors.sideB }} />
            </View>
            <Muted>
              IA: {c.nameA} {c.pctA}%
            </Muted>
          </>
        ) : null}
        {total > 0 ? (
          <Muted>
            Povo: {c.nameA} {Math.round((c.votesA / total) * 100)}% · {c.nameB} {Math.round((c.votesB / total) * 100)}%
          </Muted>
        ) : null}
        <Muted>😂 {c.funnyCount}</Muted>
      </Card>
    </Pressable>
  );
}
