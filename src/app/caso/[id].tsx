import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, Share, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { FadeIn, JudgingOverlay, Pill, SplitBar } from "@/components/motion";
import { Body, Button, Card, Chip, ErrorText, Field, Heading, Muted, Screen, Title } from "@/components/ui";
import VerdictCard from "@/components/VerdictCard";
import { answerCase, fetchCase, reportCase, setPublic, siteUrl, vote } from "@/lib/api";
import { useSession } from "@/lib/auth";
import { addToHistory } from "@/lib/history";
import { shareVerdict } from "@/lib/share";
import { colors, fonts, radius } from "@/lib/theme";
import { REPORT_REASONS, type CaseView, type PublicCase, type Role } from "@/lib/types";

const native = Platform.OS !== "web";

function PulsingHourglass() {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.14,
          duration: 750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: native,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: native,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.Text style={[s.hourglass, { transform: [{ scale: pulse }] }]} accessibilityLabel="Aguardando resposta">
      ⏳
    </Animated.Text>
  );
}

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
  const myVote = view?.myVote;

  const verdictSections: { key: string; heading: string; body: string; cardStyle?: ViewStyle }[] =
    c.status === "julgado" && c.verdict
      ? [
          {
            key: "analiseA",
            heading: `🧐 Análise de ${c.nameA}`,
            body: c.verdict.analiseA,
            cardStyle: s.cardSideA,
          },
          {
            key: "analiseB",
            heading: `🧐 Análise de ${c.nameB}`,
            body: c.verdict.analiseB,
            cardStyle: s.cardSideB,
          },
          {
            key: "veredito",
            heading: "⚖️ Veredito",
            body: c.verdict.veredito,
            cardStyle: s.cardVeredito,
          },
          {
            key: "justificativa",
            heading: "📜 Justificativa",
            body: c.verdict.justificativa,
          },
          {
            key: "sentenca",
            heading: "🔨 Sentença",
            body: c.verdict.sentenca,
            cardStyle: s.cardSentenca,
          },
          {
            key: "sugestao",
            heading: "💡 Sugestão",
            body: c.verdict.sugestao,
            cardStyle: s.cardSugestao,
          },
        ].filter((item) => Boolean(item.body))
      : [];

  return (
    <View style={s.root}>
      <Screen center={c.status === "aguardando"}>
        {c.status === "aguardando" && canAnswer ? (
          <FadeIn>
            <View style={s.waitBlock}>
              <Title>{`${c.nameA} te chamou pro julgamento`}</Title>
              <Muted>Não precisa de cadastro: conte sua versão e veja o veredito na hora.</Muted>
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
            </View>
          </FadeIn>
        ) : null}

        {c.status === "aguardando" && !canAnswer && role === "a" && inviteLink ? (
          <FadeIn>
            <View style={s.waitBlock}>
              <PulsingHourglass />
              <Pill label="AGUARDANDO O OUTRO LADO" tone="warning" />
              <Title>{`Envie o link para ${c.nameB}`}</Title>
              <Card>
                <View style={s.linkBox}>
                  <Text style={s.linkText} selectable>
                    {inviteLink}
                  </Text>
                </View>
                <Button label="📨 Enviar convite" onPress={() => void invite(inviteLink)} />
                <Button
                  label={copied ? "✅ Link copiado!" : "Copiar link"}
                  variant="ghost"
                  onPress={() => void copy(inviteLink)}
                />
                <Muted>O veredito aparece aqui automaticamente assim que {c.nameB} responder.</Muted>
              </Card>
            </View>
          </FadeIn>
        ) : null}

        {c.status === "aguardando" && !canAnswer && !(role === "a" && inviteLink) ? (
          <FadeIn>
            <View style={s.waitBlock}>
              <PulsingHourglass />
              <Pill label="EM ANDAMENTO" tone="accent" />
              <Title>{`Aguardando ${c.nameB}`}</Title>
              <Muted>Assim que {c.nameB} contar a versão, o veredito aparece aqui.</Muted>
              <Button label="Atualizar" onPress={() => void refresh()} />
            </View>
          </FadeIn>
        ) : null}

        {c.status === "julgado" && c.verdict ? (
          <>
            <FadeIn delay={0}>
              <View style={s.cardWrap}>
                <VerdictCard ref={cardRef} c={c} animate />
              </View>
            </FadeIn>

            <FadeIn delay={160}>
              <Button label="📲 Compartilhar resultado" onPress={() => void shareResult(c)} />
            </FadeIn>

            {verdictSections.map((sec, i) => (
              <FadeIn key={sec.key} delay={(i + 3) * 80}>
                <View style={[s.verdictCard, sec.cardStyle]}>
                  <Heading>{sec.heading}</Heading>
                  <Body>{sec.body}</Body>
                </View>
              </FadeIn>
            ))}

            {role && c.mode === "duelo" ? (
              <FadeIn delay={(verdictSections.length + 3) * 80}>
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
              </FadeIn>
            ) : null}

            {c.mode === "rapido" && role === "a" ? (
              <Muted>Casos no modo Rápido não vão pro Tribunal do Povo (a outra pessoa não participou).</Muted>
            ) : null}

            {c.isPublic ? (
              <FadeIn delay={(verdictSections.length + 4) * 80}>
                <Card>
                  <Heading>O que o povo acha?</Heading>
                  {totalVotes === 0 ? (
                    <Muted>Seja o primeiro a votar</Muted>
                  ) : (
                    <View style={s.voteStats}>
                      <SplitBar nameA={c.nameA} nameB={c.nameB} pctA={votePctA} height={12} />
                      <Muted>{`${c.votesA} x ${c.votesB} (${totalVotes} ${totalVotes === 1 ? "voto" : "votos"})`}</Muted>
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
              </FadeIn>
            ) : null}

            {c.isPublic ? (
              <View style={s.reportBox}>
                <Pressable onPress={() => setReportOpen((v) => !v)} accessibilityRole="button" style={s.reportTrigger}>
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
                        <Button label="Enviar denúncia" loading={reportSending} onPress={() => void submitReport()} />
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

      <JudgingOverlay visible={sending} />
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
  },
  waitBlock: {
    alignItems: "center",
    gap: 16,
    width: "100%",
  },
  hourglass: {
    fontSize: 56,
    lineHeight: 64,
  },
  linkBox: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
  },
  linkText: {
    color: colors.accent,
    fontSize: 14,
    fontFamily: fonts.bold,
    textAlign: "center",
  },
  cardWrap: {
    alignItems: "center",
    width: "100%",
  },
  verdictCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 16,
    gap: 10,
  },
  cardSideA: {
    borderLeftWidth: 4,
    borderLeftColor: colors.sideA,
  },
  cardSideB: {
    borderLeftWidth: 4,
    borderLeftColor: colors.sideB,
  },
  cardVeredito: {
    backgroundColor: "rgba(176, 124, 255, 0.12)",
    borderColor: colors.accent,
  },
  cardSentenca: {
    borderColor: "#FACC15",
  },
  cardSugestao: {
    borderColor: colors.sideA,
  },
  voteStats: {
    gap: 8,
  },
  voteActions: {
    gap: 8,
  },
  reportBox: {
    gap: 10,
  },
  reportTrigger: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  reportLink: {
    color: colors.muted,
    fontSize: 13,
    fontFamily: fonts.bold,
    textAlign: "center",
    textDecorationLine: "underline",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
});
