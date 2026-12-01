import { useEffect, useState } from "react";
import { Pressable } from "react-native";
import { router, type Href } from "expo-router";
import { Button, Card, ErrorText, Muted, Screen, Title } from "@/components/ui";
import { caseHref, getHistory } from "@/lib/history";
import type { HistoryEntry } from "@/lib/types";

export default function Historico() {
  const [items, setItems] = useState<HistoryEntry[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    getHistory()
      .then(setItems)
      .catch((e) => setError(e instanceof Error ? e.message : "Não deu pra carregar o histórico."));
  }, []);
  return (
    <Screen>
      <Title>Meus casos</Title>
      {items.length ? (
        items.map((entry) => (
          <Pressable
            key={`${entry.id}-${entry.role}`}
            accessibilityRole="link"
            onPress={() => router.push(caseHref(entry) as Href)}
          >
            <Card>
              <Title>{entry.title}</Title>
              <Muted>
                {entry.nameA} x {entry.nameB}
              </Muted>
              <Muted>Você: lado {entry.role.toUpperCase()}</Muted>
              <Muted>{new Date(entry.createdAt).toLocaleDateString("pt-BR")}</Muted>
            </Card>
          </Pressable>
        ))
      ) : (
        <>
          <Muted>Nenhum caso no histórico ainda. Bora abrir um?</Muted>
          <Button label="Abrir meu caso" onPress={() => router.push("/novo" as Href)} />
        </>
      )}
      <ErrorText>{error}</ErrorText>
      <Muted>Esse histórico fica neste aparelho. Entre na conta pra ver seus casos em qualquer lugar.</Muted>
      <Button label="Ver meu perfil" variant="ghost" onPress={() => router.push("/perfil" as Href)} />
    </Screen>
  );
}
