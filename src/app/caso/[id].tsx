import type { GenerateMetadataFunction } from "expo-server";
import { siteMeta } from "@/lib/meta";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { Body, Button, Card, Chip, ErrorText, Field, Heading, Muted, Screen, Title } from "@/components/ui";
import VerdictCard from "@/components/VerdictCard";
import { answerCase, fetchCase, reportCase, setPublic, siteUrl, vote } from "@/lib/api";
import { useSession } from "@/lib/auth";
import { addToHistory } from "@/lib/history";
import { shareVerdict } from "@/lib/share";
import { colors, radius } from "@/lib/theme";
import { REPORT_REASONS, type CaseView, type PublicCase, type Role } from "@/lib/types";

export default function Caso() {
  const { id, t, dono } = useLocalSearchParams<{ id: string; t?: string; dono?: string }>();
  const { session } = useSession();

  const [view, setView] = useState<CaseView | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [sending, setSending] = useState(false);
  const [story, setStory] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [pubLoading, setPubLoading] = useState(false);
  const [voteLoading, setVoteLoading] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportSending, setReportSending] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  const cardRef = useRef<View>(null);

  const qs = new URLSearchParams(
    Object.entries({ t, dono }).filter(([, v]) => Boolean(v)) as [string, string][],
  ).toString();
  const currentPath = `/caso/${id}${qs ? `?${qs}` : ""}`;
  const goLogin = () => router.push(`/entrar?volta=${encodeURIComponent(currentPath)}` as Href);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const result = await fetchCase(id, { t, dono });
      setView(result);
    } catch (e) {
      if ((e as { status?: number })?.status === 404) {
        setNotFound(true);
      } else {
        setError(e instanceof Error ? e.message : "Não deu pra carregar o caso.");
      }
    } finally {
      setLoading(false);
    }
  }, [id, t, dono]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const c = view?.case ?? null;
  const role = view?.role ?? null;
  const canAnswer = view?.canAnswer ?? false;

  // Whoever is waiting for the other side sees the verdict arrive without tapping "Atualizar".
  const waiting = c?.status === "aguardando" && !canAnswer;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      fetchCase(id, { t, dono }).then(
        (r) => setView(r),
        () => {},
      );
    }, 5000);
    return () => clearInterval(timer);
  }, [waiting, id, t, dono]);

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
    if (!c) return;
    setSending(true);
    setError("");
    try {
      const result = await answerCase(id, t ?? "", story);
      await addToHistory({
        id: result.case.id,
        title: result.case.title,
        role: "b",
        token: t ?? "",
        nameA: result.case.nameA,
        nameB: result.case.nameB,
        createdAt: result.case.createdAt,
      });
      setView((prev) => (prev ? { ...prev, case: result.case, canAnswer: false, role: prev.role ?? "b" } : prev));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra enviar sua versão.");
    } finally {
      setSending(false);
    }
  }

  async function togglePublic(next: boolean) {
    setPubLoading(true);
    setError("");
    try {
      const result = await setPublic(id, { t, dono }, next);
      setView((prev) => (prev ? { ...prev, case: result.case } : prev));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra atualizar a publicação.");
    } finally {
      setPubLoading(false);
    }
  }

  async function sendVote(payload: { side?: Role | null; funny?: boolean }) {
    setVoteLoading(true);
    setError("");
    try {
      const result = await vote(id, payload);
      setView((prev) => (prev ? { ...prev, case: result.case, myVote: result.myVote } : prev));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra registrar seu voto.");
    } finally {
      setVoteLoading(false);
    }
  }

  async function submitReport() {
    setReportSending(true);
    setError("");
    try {
      await reportCase(id, reportReason);
      setReportSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra enviar a denúncia.");
    } finally {
      setReportSending(false);
    }
  }

  if (loading && !c) {
    return (
      <Screen center>
        <Muted>Carregando...</Muted>
      </Screen>
    );
  }

  if (notFound) {
    return (
      <Screen center>
        <Title>Caso não encontrado</Title>
        <Muted>Esse julgamento pode ter sido apagado ou o link está errado.</Muted>
        <Button label="Voltar ao início" onPress={() => router.replace("/" as Href)} />
      </Screen>
    );
  }

  if (!c) {
    return (
      <Screen center>
        <ErrorText>{error}</ErrorText>
        <Button label="Tentar de novo" onPress={() => void refresh()} />
      </Screen>
    );
  }

  const inviteLink = view?.inviteToken ? `${siteUrl()}/caso/${id}?t=${view.inviteToken}` : "";
  const myPublic = role === "a" ? c.publicA : role === "b" ? c.publicB : false;
  const totalVotes = c.votesA + c.votesB;
  const votePctA = totalVotes > 0 ? Math.round((c.votesA / totalVotes) * 100) : 50;
  const votePctB = 100 - votePctA;
  const myVote = view?.myVote;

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

      {c.status === "aguardando" && !canAnswer && role === "a" && inviteLink ? (
        <>
          <Title>{`Agora envie o link para ${c.nameB}`}</Title>
          <Card>
            <Muted>{inviteLink}</Muted>
            <Button label="📨 Enviar convite" onPress={() => void invite(inviteLink)} />
            <Button
              label={copied ? "✅ Link copiado!" : "Copiar link"}
              variant="ghost"
              onPress={() => void copy(inviteLink)}
            />
            <Muted>O veredito aparece aqui assim que {c.nameB} responder.</Muted>
          </Card>
        </>
      ) : null}

      {c.status === "aguardando" && !canAnswer && !(role === "a" && inviteLink) ? (
        <>
          <Title>{`Aguardando ${c.nameB}`}</Title>
          <Muted>Assim que {c.nameB} contar a versão, o veredito aparece aqui.</Muted>
          <Button label="Atualizar" onPress={() => void refresh()} />
        </>
      ) : null}

      {c.status === "julgado" && c.verdict ? (
        <>
          <View style={s.cardWrap}>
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

          {role && c.mode === "duelo" ? (
            <Card>
              <Heading>🏛️ Tribunal do Povo</Heading>
              <Body>
                {c.isPublic
                  ? "Publicado no Tribunal do Povo 🏛️"
                  : "Se os dois lados autorizarem, esse caso aparece pro povo votar."}
              </Body>
              <Muted>
                {`${c.nameA}: ${c.publicA ? "✅ autorizou" : "⏳ pendente"} • ${c.nameB}: ${c.publicB ? "✅ autorizou" : "⏳ pendente"}`}
              </Muted>
              <Button
                label={myPublic ? "Retirar minha autorização" : "Autorizar no Tribunal do Povo"}
                variant={myPublic ? "ghost" : "primary"}
                loading={pubLoading}
                onPress={() => void togglePublic(!myPublic)}
              />
            </Card>
          ) : null}

          {c.mode === "rapido" && role === "a" ? (
            <Muted>Casos no modo Rápido não vão pro Tribunal do Povo (a outra pessoa não participou).</Muted>
          ) : null}

          {c.isPublic ? (
            <Card>
              <Heading>O que o povo acha?</Heading>
              {totalVotes === 0 ? (
                <Muted>Seja o primeiro a votar</Muted>
              ) : (
                <View style={s.voteStats}>
                  <View style={s.voteRow}>
                    <Text style={[s.voteLabel, s.sideA]}>
                      {c.nameA} {votePctA}% ({c.votesA})
                    </Text>
                    <Text style={[s.voteLabel, s.sideB]}>
                      ({c.votesB}) {votePctB}% {c.nameB}
                    </Text>
                  </View>
                  <View style={s.barTrack}>
                    {c.votesA > 0 ? <View style={[s.barA, { flex: c.votesA }]} /> : null}
                    {c.votesB > 0 ? <View style={[s.barB, { flex: c.votesB }]} /> : null}
                  </View>
                </View>
              )}

              {session ? (
                <View style={s.voteActions}>
                  <Button
                    label={`Concordo com ${c.nameA}`}
                    variant={myVote?.side === "a" ? "primary" : "ghost"}
                    disabled={voteLoading}
                    onPress={() => void sendVote({ side: myVote?.side === "a" ? null : "a" })}
                  />
                  <Button
                    label={`Concordo com ${c.nameB}`}
                    variant={myVote?.side === "b" ? "primary" : "ghost"}
                    disabled={voteLoading}
                    onPress={() => void sendVote({ side: myVote?.side === "b" ? null : "b" })}
                  />
                  <Button
                    label={`😂 Engraçado (${c.funnyCount})`}
                    variant={myVote?.funny ? "primary" : "ghost"}
                    disabled={voteLoading}
                    onPress={() => void sendVote({ funny: !myVote?.funny })}
                  />
                </View>
              ) : (
                <View style={s.voteActions}>
                  <Muted>Entre para votar e reagir a este caso.</Muted>
                  <Button label="Entrar" onPress={goLogin} />
                </View>
              )}
            </Card>
          ) : null}

          {c.isPublic ? (
            <View style={s.reportBox}>
              <Pressable onPress={() => setReportOpen((v) => !v)} accessibilityRole="button">
                <Text style={s.reportLink}>Denunciar caso</Text>
              </Pressable>

              {reportOpen ? (
                <Card>
                  <Heading>Denunciar caso</Heading>
                  {reportSent ? (
                    <Body>Denúncia enviada. Obrigado!</Body>
                  ) : session ? (
                    <>
                      <View style={s.chips}>
                        {REPORT_REASONS.map((reason) => (
                          <Chip
                            key={reason}
                            label={reason}
                            selected={reportReason === reason}
                            onPress={() => setReportReason(reason)}
                          />
                        ))}
                      </View>
                      <Button
                        label="Enviar denúncia"
                        loading={reportSending}
                        onPress={() => void submitReport()}
                      />
                    </>
                  ) : (
                    <>
                      <Muted>Entre para enviar uma denúncia.</Muted>
                      <Button label="Entrar" onPress={goLogin} />
                    </>
                  )}
                </Card>
              ) : null}
            </View>
          ) : null}

          <Button label="Abrir meu caso" variant="ghost" onPress={() => router.replace("/novo" as Href)} />
          <Muted>Julgamentos fictícios, gerados por IA, só para entretenimento.</Muted>
        </>
      ) : null}

      {canAnswer ? null : <ErrorText>{error}</ErrorText>}
    </Screen>
  );
}

const s = StyleSheet.create({
  cardWrap: {
    alignItems: "center",
    width: "100%",
  },
  voteStats: {
    gap: 8,
  },
  voteRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  voteLabel: {
    fontSize: 14,
    fontWeight: "700",
    flexShrink: 1,
  },
  sideA: {
    color: colors.sideA,
  },
  sideB: {
    color: colors.sideB,
    textAlign: "right",
  },
  barTrack: {
    width: "100%",
    height: 12,
    borderRadius: radius.pill,
    overflow: "hidden",
    flexDirection: "row",
    backgroundColor: colors.bg,
  },
  barA: {
    height: "100%",
    backgroundColor: colors.sideA,
  },
  barB: {
    height: "100%",
    backgroundColor: colors.sideB,
  },
  voteActions: {
    gap: 8,
  },
  reportBox: {
    gap: 10,
  },
  reportLink: {
    color: colors.muted,
    fontSize: 13,
    textAlign: "center",
    textDecorationLine: "underline",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
});

// Link preview per case: the invited side sees "X te chamou", a judged case shows the score and the card phrase.
export const generateMetadata: GenerateMetadataFunction = async (request, params) => {
  const id = String(params.id);
  if (!request) return siteMeta(request);
  try {
    const url = new URL(request.url);
    const t = url.searchParams.get("t");
    const res = await fetch(`${url.origin}/api/cases/${encodeURIComponent(id)}${t ? `?t=${encodeURIComponent(t)}` : ""}`);
    if (!res.ok) return siteMeta(request);
    const { case: c, canAnswer } = (await res.json()) as CaseView;
    const description =
      c.status === "julgado" && c.verdict
        ? `${c.nameA} ${c.verdict.pctA}% x ${100 - c.verdict.pctA}% ${c.nameB}. "${c.verdict.frase}"`
        : canAnswer
          ? `${c.nameA} te chamou pro julgamento! Conte a sua versão e descubra quem tá certo.`
          : `${c.nameA} x ${c.nameB}: o julgamento está em andamento.`;
    // never put the invite token in og:url, so a re-shared preview can't hand out the answer link
    return siteMeta(request, { title: c.title, description, path: `/caso/${id}` });
  } catch {
    return siteMeta(request);
  }
};
