import { useEffect, useState } from "react";
import { router, type Href } from "expo-router";
import { View } from "react-native";
import { Button, Card, ErrorText, Heading, Muted, Screen, Title } from "@/components/ui";
import CaseListItem from "@/components/CaseListItem";
import { FadeIn } from "@/components/motion";
import { fetchCase } from "@/lib/api";
import { getHistory, caseHref } from "@/lib/history";
import type { CaseSummary, HistoryEntry } from "@/lib/types";
import { colors } from "@/lib/theme";

type Row = { entry: HistoryEntry; summary?: CaseSummary; failed?: boolean };
export default function Historico() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const history = (await getHistory()).slice(0, 30);
        if (!active) return;
        setRows(history.map((entry) => ({ entry })));
        const results = await Promise.allSettled(
          history.map((entry) => fetchCase(entry.id, entry.role === "a" ? { dono: entry.token } : { t: entry.token })),
        );
        if (!active) return;
        setRows(
          history.map((entry, i) => {
            const r = results[i];
            if (r.status === "rejected") return { entry, failed: true };
            const c = r.value.case;
            return {
              entry,
              summary: {
                id: c.id,
                title: c.title,
                category: c.category,
                mode: c.mode,
                status: c.status,
                nameA: c.nameA,
                nameB: c.nameB,
                pctA: c.verdict?.pctA ?? null,
                frase: c.verdict?.frase ?? null,
                votesA: c.votesA,
                votesB: c.votesB,
                funnyCount: c.funnyCount,
                createdAt: c.createdAt,
              },
            };
          }),
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : "Não deu pra carregar o histórico.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  return (
    <Screen>
      <Title>Meus casos</Title>
      <Muted>Suas tretas julgadas e em andamento, tudo num só lugar.</Muted>
      {rows.map((row, i) =>
        row.summary ? (
          <FadeIn key={`${row.entry.id}-${row.entry.role}`} delay={i * 80}>
            <CaseListItem c={row.summary} href={caseHref(row.entry)} role={row.entry.role} />
          </FadeIn>
        ) : row.failed ? (
          <FadeIn key={`${row.entry.id}-${row.entry.role}`} delay={i * 80}>
            <Card>
              <Heading>{row.entry.title}</Heading>
              <Muted>Indisponível</Muted>
            </Card>
          </FadeIn>
        ) : (
          <Card key={`${row.entry.id}-${row.entry.role}`}>
            <ViewPlaceholder />
          </Card>
        ),
      )}
      {!loading && !rows.length && (
        <>
          <Muted>Nenhum caso por aqui ainda. Bora abrir um?</Muted>
          <Button label="Abrir meu caso" onPress={() => router.push("/novo" as Href)} />
        </>
      )}
      {loading && <Muted>Reunindo os autos...</Muted>}
      <ErrorText>{error}</ErrorText>
      <Muted>Esse histórico fica neste aparelho. Entre na conta pra ver seus casos em qualquer lugar.</Muted>
      <Button label="Ver meu perfil" variant="ghost" onPress={() => router.push("/perfil" as Href)} />
    </Screen>
  );
}

function ViewPlaceholder() {
  return (
    <View
      style={{ height: 150, borderRadius: 24, backgroundColor: colors.card, borderWidth: 2, borderColor: colors.border, opacity: 0.5 }}
    />
  );
}
