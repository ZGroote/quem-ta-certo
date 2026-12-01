import { useCallback, useEffect, useRef, useState } from "react";
import { Share, View } from "react-native";
import { useLocalSearchParams, router, type Href } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { Body, Button, Card, ErrorText, Field, Heading, Muted, Screen, Title } from "@/components/ui";
import { answerCase, fetchCase, siteUrl } from "@/lib/api";
import type { PublicCase } from "@/lib/types";
import VerdictCard from "@/components/VerdictCard";
import { shareVerdict } from "@/lib/share";

export default function Caso() {
  const { id, t, convite } = useLocalSearchParams<{ id: string; t?: string; convite?: string }>();
  const [c, setC] = useState<PublicCase | null>(null);
  const [canAnswer, setCanAnswer] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [story, setStory] = useState("");
  const [error, setError] = useState("");
  const cardRef = useRef<View>(null);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchCase(id, t);
      setC(result.case);
      setCanAnswer(result.canAnswer);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra carregar o caso.");
    } finally {
      setLoading(false);
    }
  }, [id, t]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  // Whoever is waiting for the other side sees the verdict arrive without tapping "Atualizar".
  const waiting = c?.status === "aguardando" && !canAnswer;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      fetchCase(id, t).then((r) => { setC(r.case); setCanAnswer(r.canAnswer); }, () => {});
    }, 5000);
    return () => clearInterval(timer);
  }, [waiting, id, t]);
  const [copied, setCopied] = useState(false);
  async function copy(link: string) {
    await Clipboard.setStringAsync(link);
    setCopied(true);
  }
  // Share sheets reject when the user cancels or the browser has no share API; fall back to copying.
  async function invite(link: string) {
    try {
      await Share.share({ message: `Me ajuda nesse julgamento: ${link}` });
    } catch {
      await copy(link);
    }
  }
  async function shareResult(caseData: PublicCase) {
    try {
      await shareVerdict(cardRef, caseData, `${siteUrl()}/caso/${id}`);
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setError("Não deu pra compartilhar. Tire um print do card 😉");
    }
  }
  async function answer() {
    setSending(true);
    setError("");
    try {
      const result = await answerCase(id, t ?? "", story);
      setC(result.case);
      setCanAnswer(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra enviar sua versão.");
    } finally {
      setSending(false);
    }
  }
  if (loading && !c)
    return (
      <Screen center>
        <Muted>Carregando...</Muted>
      </Screen>
    );
  if (!c)
    return (
      <Screen center>
        <ErrorText>{error}</ErrorText>
        <Button label="Tentar de novo" onPress={() => void refresh()} />
      </Screen>
    );
  const link = `${siteUrl()}/caso/${id}?t=${convite}`;
  return (
    <Screen center>
      {c.status === "aguardando" && canAnswer ? (
        <>
          <Title>{`${c.nameA} te chamou pro julgamento`}</Title>
          <Card>
            <Muted>{c.title}</Muted>
            <Field label="Sua versão" multiline value={story} onChangeText={setStory} />
            <ErrorText>{error}</ErrorText>
            <Button
              label={sending ? "🔨 Preparando o veredito..." : "⚖️ Enviar minha versão"}
              loading={sending}
              onPress={() => void answer()}
            />
          </Card>
        </>
      ) : null}
      {c.status === "aguardando" && !canAnswer && convite ? (
        <>
          <Title>{`Agora envie o link para ${c.nameB}`}</Title>
          <Card>
            <Muted>{link}</Muted>
            <Button label="📨 Enviar convite" onPress={() => void invite(link)} />
            <Button label={copied ? "✅ Link copiado!" : "Copiar link"} variant="ghost" onPress={() => void copy(link)} />
            <Muted>O veredito aparece aqui assim que {c.nameB} responder.</Muted>
          </Card>
        </>
      ) : null}
      {c.status === "aguardando" && !canAnswer && !convite && (
        <>
          <Title>{`Aguardando ${c.nameB} contar a versão`}</Title>
          <Button label="Atualizar" onPress={() => void refresh()} />
        </>
      )}
      {c.status === "julgado" && c.verdict && (
        <>
          <View style={{ alignItems: "center", width: "100%" }}>
            <VerdictCard ref={cardRef} c={c} />
          </View>
          <Button label="📲 Compartilhar resultado" onPress={() => void shareResult(c)} />
          {[
            [`Análise de ${c.nameA}`, c.verdict.analiseA],
            [`Análise de ${c.nameB}`, c.verdict.analiseB],
            ["Veredito", c.verdict.veredito],
            ["Justificativa", c.verdict.justificativa],
            ["Sentença", c.verdict.sentenca],
            ["Sugestão", c.verdict.sugestao],
          ]
            .filter(([, v]) => Boolean(v))
            .map(([heading, body]) => (
              <Card key={heading}>
                <Heading>{heading}</Heading>
                <Body>{body}</Body>
              </Card>
            ))}
          <Button label="Abrir meu caso" variant="ghost" onPress={() => router.replace("/novo" as Href)} />
          <Muted>Julgamentos fictícios, gerados por IA, só para entretenimento.</Muted>
        </>
      )}
      {canAnswer ? null : <ErrorText>{error}</ErrorText>}
    </Screen>
  );
}
