import type { GenerateMetadataFunction } from "expo-server";
import { siteMeta } from "@/lib/meta";
import { getCase } from "@/lib/server/db";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, Share, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import * as Clipboard from "expo-clipboard";
import AdSlot from "@/components/AdSlot";
import { FadeIn, JudgingOverlay, Pill, SplitBar } from "@/components/motion";
import { Body, Button, Card, Chip, ErrorText, Field, Heading, Muted, Screen, Title } from "@/components/ui";
import VerdictCard from "@/components/VerdictCard";
import VerdictScene from "@/components/VerdictScene";
import { CharacterPicker, loadPreferredCharacter } from "@/components/Mascots";
import {
  answerCase,
  fetchCase,
  juryVote,
  markNotificationsRead,
  reportCase,
  setPublic,
  siteUrl,
  vote,
} from "@/lib/api";
import { useSession } from "@/lib/auth";
import { addToHistory, deviceKey } from "@/lib/history";
import { shareVerdict } from "@/lib/share";
import { colors, fonts, radius } from "@/lib/theme";
import { JUDGES, REPORT_REASONS, type CaseView, type CharacterId, type PublicCase, type Role } from "@/lib/types";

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
    <Animated.Text
      style={[s.hourglass, { transform: [{ scale: pulse }] }]}
      accessibilityLabel="Aguardando resposta"
    >
      ⏳
    </Animated.Text>
  );
}

export default function Caso() {
  const { id, t, dono, juri } = useLocalSearchParams<{ id: string; t?: string; dono?: string; juri?: string }>();
  const { session } = useSession();

  const [view, setView] = useState<CaseView | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [sending, setSending] = useState(false);
  const [story, setStory] = useState("");
  const [charB, setCharB] = useState<CharacterId>("tantofaz");
  useEffect(() => {
    void loadPreferredCharacter().then((x) => x && setCharB(x));
  }, []);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [juryCopied, setJuryCopied] = useState(false);

  const [pubLoading, setPubLoading] = useState(false);
  const [voteLoading, setVoteLoading] = useState(false);
  const [juryLoading, setJuryLoading] = useState(false);
  const [myJurySide, setMyJurySide] = useState<Role | null>(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportSending, setReportSending] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  const cardRef = useRef<View>(null);

  const qs = new URLSearchParams(
    Object.entries({ t, dono, juri }).filter(([, v]) => Boolean(v)) as [string, string][],
  ).toString();
  const currentPath = `/caso/${id}${qs ? `?${qs}` : ""}`;
  const goLogin = () => router.push(`/entrar?volta=${encodeURIComponent(currentPath)}` as Href);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const result = await fetchCase(id, { t, dono, juri });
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
  }, [id, t, dono, juri]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const c = view?.case ?? null;
  const role = view?.role ?? null;
  const canAnswer = view?.canAnswer ?? false;
  const canJury = view?.canJury ?? false;

  // Mark notifications read when a logged-in user opens a judged case.
  useEffect(() => {
    if (session && c?.status === "julgado") {
      markNotificationsRead({ caseId: id }).catch(() => {});
    }
  }, [session, c?.status, id]);

  // Whoever is waiting for the other side sees the verdict arrive without tapping "Atualizar".
  const waiting = c?.status === "aguardando" && !canAnswer;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      fetchCase(id, { t, dono, juri }).then(
        (r) => setView(r),
        () => {},
      );
    }, 5000);
    return () => clearInterval(timer);
  }, [waiting, id, t, dono, juri]);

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

  async function copyJuryLink(link: string) {
    await Clipboard.setStringAsync(link);
    setJuryCopied(true);
  }

  async function shareJuryLink(link: string) {
    try {
      await Share.share({ message: `Você foi convocado pro júri popular! Vota quem tá certo: ${link}` });
    } catch {
      await copyJuryLink(link);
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
      const result = await answerCase(id, t ?? "", story, charB);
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

  async function castJuryVote(side: Role) {
    if (!juri) return;
    setJuryLoading(true);
    setError("");
    try {
      const key = await deviceKey();
      const res = await juryVote(id, juri, side, key);
      setMyJurySide(res.mySide);
      setView((prev) =>
        prev ? { ...prev, case: { ...prev.case, juryA: res.juryA, juryB: res.juryB } } : prev,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra registrar seu voto no júri.");
    } finally {
      setJuryLoading(false);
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
  const juryLink = view?.juryToken ? `${siteUrl()}/caso/${id}?juri=${view.juryToken}` : "";
  const myPublic = role === "a" ? c.publicA : role === "b" ? c.publicB : false;
  const totalVotes = c.votesA + c.votesB;
  const votePctA = totalVotes > 0 ? Math.round((c.votesA / totalVotes) * 100) : 50;
  const totalJury = c.juryA + c.juryB;
  const juryPctA = totalJury > 0 ? Math.round((c.juryA / totalJury) * 100) : 50;
  const myVote = view?.myVote;

  const juryTechA = c.juryTech ? c.juryTech.filter((v) => v.voto === "a").length : 0;
  const juryTechB = c.juryTech ? c.juryTech.filter((v) => v.voto === "b").length : 0;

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

  const showVerdict = c.status === "julgado" && Boolean(c.verdict) && (!canJury || Boolean(myJurySide));

  return (
    <View style={s.root}>
      <Screen center={c.status === "aguardando"}>
        {c.status === "aguardando" && canAnswer ? (
          <FadeIn>
            <View style={s.waitBlock}>
              {c.juryTechRequested ? <Pill label="Júri técnico convocado" tone="accent" /> : null}
              <Title>{`${c.nameA} te chamou pro julgamento`}</Title>
              <Card>
                <Muted>{c.title}</Muted>
                <Field label="Sua versão" multiline value={story} onChangeText={setStory} />
                <Heading>Seu personagem</Heading>
                <CharacterPicker value={charB} onChange={setCharB} remember />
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
              <View style={s.pillsRow}>
                <Pill label="AGUARDANDO O OUTRO LADO" tone="warning" />
                {c.juryTechRequested ? <Pill label="Júri técnico convocado" tone="accent" /> : null}
              </View>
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
              <View style={s.pillsRow}>
                <Pill label="EM ANDAMENTO" tone="accent" />
                {c.juryTechRequested ? <Pill label="Júri técnico convocado" tone="accent" /> : null}
              </View>
              <Title>{`Aguardando ${c.nameB}`}</Title>
              <Muted>Assim que {c.nameB} contar a versão, o veredito aparece aqui.</Muted>
              <Button label="Atualizar" onPress={() => void refresh()} />
            </View>
          </FadeIn>
        ) : null}

        {c.status === "julgado" && canJury ? (
          <FadeIn>
            <View style={s.juryBlock}>
              <Title>Você foi convocado pro júri!</Title>
              <Muted>Leia as duas versões e vote. Depois você vê o que a IA decidiu.</Muted>

              <Card>
                <Heading>{c.title}</Heading>
              </Card>

              {c.storyA ? (
                <View style={[s.verdictCard, s.cardSideA]}>
                  <Heading>{`Versão de ${c.nameA}`}</Heading>
                  <Body>{c.storyA}</Body>
                </View>
              ) : null}

              {c.storyB ? (
                <View style={[s.verdictCard, s.cardSideB]}>
                  <Heading>{`Versão de ${c.nameB}`}</Heading>
                  <Body>{c.storyB}</Body>
                </View>
              ) : null}

              <Card>
                <Heading>Qual lado tem razão?</Heading>
                <View style={s.voteActions}>
                  <Button
                    label={`Fico com ${c.nameA}`}
                    variant={myJurySide === "a" ? "primary" : "ghost"}
                    loading={juryLoading && myJurySide !== "b"}
                    disabled={juryLoading}
                    onPress={() => void castJuryVote("a")}
                  />
                  <Button
                    label={`Fico com ${c.nameB}`}
                    variant={myJurySide === "b" ? "primary" : "ghost"}
                    loading={juryLoading && myJurySide !== "a"}
                    disabled={juryLoading}
                    onPress={() => void castJuryVote("b")}
                  />
                </View>

                {myJurySide ? (
                  <View style={s.voteStats}>
                    <Text style={s.myJuryVote}>
                      {`Seu voto: ${myJurySide === "a" ? c.nameA : c.nameB}`}
                    </Text>
                    {totalJury > 0 ? (
                      <SplitBar nameA={c.nameA} nameB={c.nameB} pctA={juryPctA} labels height={12} />
                    ) : null}
                  </View>
                ) : null}
              </Card>
            </View>
          </FadeIn>
        ) : null}

        {showVerdict && c.verdict ? (
          <>
            <FadeIn delay={0}>
              <VerdictScene c={c} />
            </FadeIn>

            <FadeIn delay={80}>
              <View style={s.cardWrap}>
                <VerdictCard ref={cardRef} c={c} />
              </View>
            </FadeIn>

            <FadeIn delay={160}>
              <Button label="📲 Compartilhar resultado" onPress={() => void shareResult(c)} />
            </FadeIn>

            <AdSlot placement="veredito" />

            {c.juryTech && c.juryTech.length > 0 ? (
              <FadeIn delay={200}>
                <Card>
                  <View style={s.juryTechHead}>
                    <Heading>🧑‍⚖️ Júri técnico</Heading>
                    <Pill label={`${juryTechA} x ${juryTechB}`} tone="accent" />
                  </View>
                  <View style={s.juryTechList}>
                    {c.juryTech.map((jv, idx) => {
                      const judgeInfo = JUDGES.find((j) => j.id === jv.judge);
                      const votedName = jv.voto === "a" ? c.nameA : c.nameB;
                      return (
                        <View key={`${jv.judge}-${idx}`} style={s.juryTechItem}>
                          <View style={s.juryTechRow}>
                            <Text style={s.juryTechJudge}>
                              {judgeInfo ? `${judgeInfo.emoji} ${judgeInfo.label}` : jv.judge}
                            </Text>
                            <Text style={[s.juryTechVote, jv.voto === "a" ? s.sideA : s.sideB]}>
                              {`vota em ${votedName}`}
                            </Text>
                          </View>
                          <Body>{jv.comentario}</Body>
                        </View>
                      );
                    })}
                  </View>
                </Card>
              </FadeIn>
            ) : null}

            {verdictSections.map((sec, i) => (
              <FadeIn key={sec.key} delay={(i + 3) * 80}>
                <View style={[s.verdictCard, sec.cardStyle]}>
                  <Heading>{sec.heading}</Heading>
                  <Body>{sec.body}</Body>
                </View>
              </FadeIn>
            ))}

            {juryLink ? (
              <FadeIn delay={(verdictSections.length + 3) * 80}>
                <Card>
                  <Heading>👥 Júri popular</Heading>
                  <Body>Chame os amigos pra votar quem tá certo</Body>
                  {totalJury > 0 ? (
                    <View style={s.voteStats}>
                      <SplitBar nameA={c.nameA} nameB={c.nameB} pctA={juryPctA} labels height={12} />
                      <Muted>{`${c.juryA} x ${c.juryB} (${totalJury} ${totalJury === 1 ? "voto" : "votos"})`}</Muted>
                    </View>
                  ) : null}
                  <Button label="📨 Compartilhar" onPress={() => void shareJuryLink(juryLink)} />
                  <Button
                    label={juryCopied ? "✅ Link copiado!" : "Copiar link"}
                    variant="ghost"
                    onPress={() => void copyJuryLink(juryLink)}
                  />
                </Card>
              </FadeIn>
            ) : null}

            {role && c.mode === "duelo" ? (
              <FadeIn delay={(verdictSections.length + 4) * 80}>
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
              <FadeIn delay={(verdictSections.length + 5) * 80}>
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
                <Pressable
                  onPress={() => setReportOpen((v) => !v)}
                  accessibilityRole="button"
                  style={s.reportTrigger}
                >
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
  pillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  hourglass: {
    fontSize: 56,
    lineHeight: 64,
  },
  linkBox: {
    backgroundColor: colors.bg,
    borderWidth: 2,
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
  juryBlock: {
    gap: 14,
    width: "100%",
  },
  myJuryVote: {
    color: colors.accent,
    fontSize: 15,
    fontFamily: fonts.extrabold,
    textAlign: "center",
  },
  juryTechHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  juryTechList: {
    gap: 12,
  },
  juryTechItem: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    padding: 12,
    gap: 6,
  },
  juryTechRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
  },
  juryTechJudge: {
    color: colors.text,
    fontSize: 14,
    fontFamily: fonts.extrabold,
  },
  juryTechVote: {
    fontSize: 13,
    fontFamily: fonts.extrabold,
  },
  sideA: {
    color: colors.sideA,
  },
  sideB: {
    color: colors.sideB,
  },
  cardWrap: {
    alignItems: "center",
    width: "100%",
  },
  verdictCard: {
    backgroundColor: colors.card,
    borderWidth: 2,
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
    backgroundColor: colors.card,
    borderColor: colors.accent,
  },
  cardSentenca: {
    borderColor: colors.border,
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

// Link preview per case (WhatsApp/Instagram/X). Runs on the server only: reads the case straight from the DB.
// The invited side's link shows "X te chamou"; a judged case shows the score and the card phrase.
export const generateMetadata: GenerateMetadataFunction = async (request, params) => {
  const id = String(params.id);
  try {
    const row = await getCase(id);
    if (!row || row.hidden) return siteMeta(request);
    const t = request ? new URL(request.url).searchParams.get("t") : null;
    const v = row.verdict;
    const description =
      row.status === "julgado" && v
        ? `${row.name_a} ${v.pctA}% x ${100 - v.pctA}% ${row.name_b}. "${v.frase}"`
        : t && t === row.invite_token
          ? `${row.name_a} te chamou pro julgamento! Conte a sua versão e descubra quem tá certo.`
          : `${row.name_a} x ${row.name_b}: o julgamento está em andamento.`;
    // never put tokens in og:url, so a re-shared preview can't hand out the answer link
    return siteMeta(request, { title: row.title, description, path: `/caso/${id}` });
  } catch {
    return siteMeta(request);
  }
};
