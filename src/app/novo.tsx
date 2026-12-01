import { useState } from "react";
import { View } from "react-native";
import { router, type Href } from "expo-router";
import { Button, Chip, ErrorText, Field, Muted, Screen, Title } from "@/components/ui";
import { createCase } from "@/lib/api";
import { addToHistory, caseHref } from "@/lib/history";
import { CATEGORIES, JUDGES, LIMITS, MODES, type Category, type JudgeId, type ModeId } from "@/lib/types";

export default function Novo() {
  const [title, setTitle] = useState("");
  const [nameA, setNameA] = useState("");
  const [nameB, setNameB] = useState("");
  const [category, setCategory] = useState<Category>(CATEGORIES[0]);
  const [judge, setJudge] = useState<JudgeId>(JUDGES[0].id);
  const [mode, setMode] = useState<ModeId>(MODES[0].id);
  const [storyA, setStoryA] = useState("");
  const [storyB, setStoryB] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    setLoading(true);
    setError("");
    try {
      const result = await createCase({
        title,
        nameA,
        nameB,
        category,
        judge,
        mode,
        storyA,
        ...(mode === "rapido" ? { storyB } : {}),
      });
      const c = result.case;
      const entry = { id: c.id, title: c.title, role: "a" as const, token: result.ownerToken, nameA: c.nameA, nameB: c.nameB, createdAt: c.createdAt };
      await addToHistory(entry);
      router.replace(caseHref(entry) as Href);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra criar o caso.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <Screen>
      <Title>Conte o caso</Title>
      <Field
        label="Título"
        placeholder="O crime da última fatia de pizza"
        maxLength={LIMITS.title}
        value={title}
        onChangeText={setTitle}
      />
      <Field label="Seu nome" maxLength={LIMITS.name} value={nameA} onChangeText={setNameA} />
      <Field label="Nome da outra pessoa" maxLength={LIMITS.name} value={nameB} onChangeText={setNameB} />
      <Muted>Categoria</Muted>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {CATEGORIES.map((x) => (
          <Chip key={x} label={x} selected={category === x} onPress={() => setCategory(x)} />
        ))}
      </View>
      <Muted>Escolha o juiz</Muted>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {JUDGES.map((x) => (
          <Chip key={x.id} label={`${x.emoji} ${x.label}`} selected={judge === x.id} onPress={() => setJudge(x.id)} />
        ))}
      </View>
      <Muted>Modo</Muted>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {MODES.map((x) => (
          <Chip key={x.id} label={`${x.emoji} ${x.label}`} selected={mode === x.id} onPress={() => setMode(x.id)} />
        ))}
      </View>
      <Muted>{MODES.find((x) => x.id === mode)?.hint}</Muted>
      <Field label="Sua versão" multiline maxLength={LIMITS.story} value={storyA} onChangeText={setStoryA} />
      {mode === "rapido" && (
        <Field
          label={`Versão de ${nameB || "outra pessoa"}`}
          multiline
          maxLength={LIMITS.story}
          value={storyB}
          onChangeText={setStoryB}
        />
      )}
      <Muted>Sem cadastro. Em poucos passos.</Muted>
      <ErrorText>{error}</ErrorText>
      <Button label={loading ? "🔨 Analisando os autos..." : "⚖️ Abrir o caso"} loading={loading} onPress={submit} />
    </Screen>
  );
}
