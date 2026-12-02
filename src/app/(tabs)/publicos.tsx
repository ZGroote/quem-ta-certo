import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { router, type Href } from "expo-router";
import { Button, Chip, ErrorText, Heading, Muted, Screen, Title } from "@/components/ui";
import CaseListItem from "@/components/CaseListItem";
import { FadeIn } from "@/components/motion";
import { fetchPublic } from "@/lib/api";
import type { CaseSummary } from "@/lib/types";
import { colors } from "@/lib/theme";

type Sort = "engracados" | "recentes";
export default function Publicos() {
  const [sort, setSort] = useState<Sort>("engracados");
  const [items, setItems] = useState<CaseSummary[]>([]);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(
    async (next = 0, replace = false) => {
      setLoading(true);
      setError("");
      try {
        const r = await fetchPublic(sort, next);
        setItems((old) => (replace ? r.cases : [...old, ...r.cases]));
        setPage(next);
        setMore(r.cases.length >= 20);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Não deu pra carregar os casos.");
      } finally {
        setLoading(false);
      }
    },
    [sort],
  );
  useEffect(() => {
    setItems([]);
    void load(0, true);
  }, [load]);
  return (
    <Screen>
      <Title accent="Povo">Tribunal do</Title>
      <Muted>Casos que os dois lados autorizaram publicar. Vote em quem tá certo!</Muted>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 8 }}>
        <Chip label="Mais engraçados" selected={sort === "engracados"} onPress={() => setSort("engracados")} />
        <Chip label="Recentes" selected={sort === "recentes"} onPress={() => setSort("recentes")} />
      </View>
      {items.map((c, i) => (
        <FadeIn key={c.id} delay={i * 80}>
          <CaseListItem c={c} href={`/caso/${c.id}`} rank={sort === "engracados" ? i + 1 : undefined} />
        </FadeIn>
      ))}
      {!loading && !items.length && (
        <View
          style={{
            alignItems: "center",
            gap: 12,
            padding: 24,
            borderRadius: 24,
            backgroundColor: colors.card,
            borderWidth: 2,
            borderColor: colors.border,
          }}
        >
          <Muted>⚖️</Muted>
          <Heading>Nenhuma treta no tribunal ainda</Heading>
          <Muted>Abra seu caso e convide os dois lados a publicar. A plateia já está a postos!</Muted>
          <Button label="Abrir meu caso" onPress={() => router.push("/novo" as Href)} />
        </View>
      )}
      {/* Empty state handled above. */}
      {false && (
        <>
          <Muted>Nenhum caso público ainda. Abra o seu e autorize publicar!</Muted>
          <Button label="Abrir meu caso" onPress={() => router.push("/novo" as Href)} />
        </>
      )}
      {loading && <Muted>Buscando as tretas...</Muted>}
      <ErrorText>{error}</ErrorText>
      {more && <Button label="Carregar mais" loading={loading} onPress={() => void load(page + 1)} />}
    </Screen>
  );
}
