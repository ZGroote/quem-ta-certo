import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { Button, Card, Chip, ErrorText, Field, Heading, Muted, Screen, Title } from "@/components/ui";
import { JudgingOverlay } from "@/components/motion";
import { CharacterPicker, Judge, loadPreferredCharacter } from "@/components/Mascots";
import { Pill } from "@/components/motion";
import { createCase, unlockJudge } from "@/lib/api";
import { useBilling } from "@/lib/billing";
import { useSession } from "@/lib/auth";
import { addToHistory, caseHref } from "@/lib/history";
import {
  CATEGORY_EMOJI,
  CATEGORIES,
  JUDGES,
  LIMITS,
  MODES,
  type Category,
  type JudgeId,
  type ModeId,
  COSTS,
  isPremiumJudge,
  type Tier,
  type CharacterId,
} from "@/lib/types";
import { colors, fonts, radius } from "@/lib/theme";

export default function Novo() {
  const [step, setStep] = useState(1);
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
  const { info, setInfo } = useBilling();
  const [lockedJudge, setLockedJudge] = useState<JudgeId | null>(null);
  const [tier, setTier] = useState<Tier>("padrao");
  const [juryTech, setJuryTech] = useState(false);
  const { session, ready } = useSession();
  const [charA, setCharA] = useState<CharacterId>("deboa");
  const [charB, setCharB] = useState<CharacterId>("tantofaz");
  useEffect(() => {
    void loadPreferredCharacter().then((c) => c && setCharA(c));
  }, []);
  function next() {
    setError("");
    if (step === 1 && (!title.trim() || !nameA.trim() || !nameB.trim()))
      return setError("Preenche o título e os nomes pra seguir.");
    setStep(step + 1);
  }
  async function submit() {
    if (!storyA.trim() || (mode === "rapido" && !storyB.trim()))
      return setError("Conta os dois lados da treta pra gente julgar.");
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
        tier,
        juryTech,
        charA,
        ...(mode === "rapido" ? { charB } : {}),
      });
      const c = result.case;
      const entry = {
        id: c.id,
        title: c.title,
        role: "a" as const,
        token: result.ownerToken,
        nameA: c.nameA,
        nameB: c.nameB,
        createdAt: c.createdAt,
      };
      await addToHistory(entry);
      router.replace(caseHref(entry) as Href);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra criar o caso.");
    } finally {
      setLoading(false);
    }
  }
  // Opening a case requires an account (the invited side answers without one).
  if (!ready) {
    return (
      <Screen center>
        <Muted>Carregando...</Muted>
      </Screen>
    );
  }
  if (!session) {
    return (
      <Screen center>
        <View style={{ alignItems: "center" }} accessibilityElementsHidden>
          <Judge judge="serio" size={90} />
        </View>
        <Title accent="caso">Entre pra abrir seu</Title>
        <Muted>
          Com a conta, seus casos ficam salvos, você acompanha o veredito e pode publicar no Tribunal do Povo.
        </Muted>
        <Card>
          <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.text, lineHeight: 20 }}>
            🔗 Quem recebe o seu convite responde sem precisar de cadastro.
          </Text>
        </Card>
        <Button label="Entrar" onPress={() => router.push("/entrar?volta=%2Fnovo" as Href)} />
      </Screen>
    );
  }

  return (
    <>
      <Screen>
        <Muted>Passo {step} de 3</Muted>
        <View style={{ height: 6, backgroundColor: colors.border, borderRadius: 8, overflow: "hidden" }}>
          <View style={{ height: 6, width: `${step * 33.34}%`, backgroundColor: colors.accent, borderRadius: 8 }} />
        </View>
        <Title>{step === 1 ? "Conte o caso" : step === 2 ? "Escolha o juiz" : "Sua versão"}</Title>
        {step === 1 && (
          <>
            <Field
              label="Título"
              placeholder="O crime da última fatia de pizza"
              value={title}
              onChangeText={setTitle}
              maxLength={LIMITS.title}
            />
            <Field label="Seu nome" value={nameA} onChangeText={setNameA} maxLength={LIMITS.name} />
            <Field label="Nome da outra pessoa" value={nameB} onChangeText={setNameB} maxLength={LIMITS.name} />
            <Heading>Seu personagem</Heading>
            <CharacterPicker value={charA} onChange={setCharA} remember />
            <Heading>Qual é a treta?</Heading>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {CATEGORIES.map((x) => (
                <Chip
                  key={x}
                  label={`${CATEGORY_EMOJI[x]} ${x}`}
                  selected={category === x}
                  onPress={() => setCategory(x)}
                />
              ))}
            </View>
          </>
        )}
        {step === 2 && (
          <>
            {/* compact cards so step 2 fits on one phone screen without scrolling */}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {JUDGES.map((x) => {
                const on = judge === x.id;
                const premium = isPremiumJudge(x.id);
                const unlocked = !premium || info?.plus || info?.unlockedJudges.includes(x.id);
                return (
                  <Pressable
                    key={x.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${x.label}: ${x.desc}`}
                    onPress={() => (unlocked ? (setJudge(x.id), setLockedJudge(null)) : setLockedJudge(x.id))}
                    style={{
                      width: "48.5%",
                      flexGrow: 1,
                      paddingVertical: 10,
                      paddingHorizontal: 12,
                      borderRadius: radius.lg,
                      borderWidth: on ? 2 : 1,
                      borderColor: on ? colors.accent : colors.border,
                      backgroundColor: on ? colors.win : colors.card,
                      gap: 4,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Judge judge={x.id} size={40} />
                      <Text style={{ fontFamily: fonts.black, fontSize: 13, color: colors.text, textTransform: "uppercase", flexShrink: 1 }}>
                        {x.label}
                      </Text>
                    </View>
                    {premium && !unlocked && <Pill label={`${COSTS.unlockJudge} créditos`} tone="warning" />}
                    {premium && info?.plus && <Pill label="Plus" tone="success" />}
                    <Text
                      numberOfLines={2}
                      style={{ fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: colors.muted }}
                    >
                      {x.desc}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {lockedJudge && (
              <Card>
                <Heading>
                  Desbloquear {JUDGES.find((j) => j.id === lockedJudge)?.label} por {COSTS.unlockJudge} créditos?
                </Heading>
                <Button
                  label="Desbloquear"
                  onPress={() =>
                    void unlockJudge(lockedJudge)
                      .then((b) => {
                        setInfo(b);
                        setJudge(lockedJudge);
                        setLockedJudge(null);
                        setError("");
                      })
                      .catch((e) => setError(e instanceof Error ? e.message : "Não deu pra desbloquear."))
                  }
                />
                <Button label="Ver loja" variant="ghost" onPress={() => router.push("/loja" as Href)} />
              </Card>
            )}
            <Heading>Como vai rolar?</Heading>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {MODES.map((x) => {
                const on = mode === x.id;
                return (
                  <Pressable
                    key={x.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => setMode(x.id)}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      paddingHorizontal: 12,
                      borderRadius: radius.lg,
                      borderWidth: on ? 2 : 1,
                      borderColor: on ? colors.accent : colors.border,
                      backgroundColor: on ? colors.win : colors.card,
                      gap: 4,
                    }}
                  >
                    <Text style={{ fontFamily: fonts.extrabold, fontSize: 16, color: colors.text }}>
                      {x.emoji} {x.label}
                    </Text>
                    <Text
                      numberOfLines={2}
                      style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.muted, lineHeight: 16 }}
                    >
                      {x.hint}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
        {step === 3 && (
          <>
            <Field label="Sua versão" multiline maxLength={LIMITS.story} value={storyA} onChangeText={setStoryA} />
            <Muted>
              {storyA.length}/{LIMITS.story}
            </Muted>
            {mode === "rapido" && (
              <>
                <Field
                  label={`Versão de ${nameB || "outra pessoa"}`}
                  multiline
                  maxLength={LIMITS.story}
                  value={storyB}
                  onChangeText={setStoryB}
                />
                <Muted>
                  {storyB.length}/{LIMITS.story}
                </Muted>
                <Heading>Personagem de {nameB || "outra pessoa"}</Heading>
                <CharacterPicker value={charB} onChange={setCharB} />
              </>
            )}
            <Card>
              <Heading>Turbinar o julgamento</Heading>
              <Muted>
                Saldo: {info?.credits ?? 0} créditos · Total:{" "}
                {(tier === "premium" ? COSTS.premium : 0) + (juryTech && !info?.plus ? COSTS.juryTech : 0)} créditos
              </Muted>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: tier === "premium" }}
                onPress={() => setTier(tier === "premium" ? "padrao" : "premium")}
                style={{ minHeight: 48, justifyContent: "center" }}
              >
                <Text style={{ fontFamily: fonts.semibold, color: colors.text }}>
                  ✨ Julgamento premium · análise mais caprichada · {COSTS.premium} créditos
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: juryTech }}
                onPress={() => setJuryTech(!juryTech)}
                style={{ minHeight: 48, justifyContent: "center" }}
              >
                <Text style={{ fontFamily: fonts.semibold, color: colors.text }}>
                  ⚖️ Júri técnico · 3 juízes votam · {info?.plus ? "grátis no Plus" : `${COSTS.juryTech} créditos`}
                </Text>
              </Pressable>
              {(tier === "premium" ? COSTS.premium : 0) + (juryTech && !info?.plus ? COSTS.juryTech : 0) >
                (info?.credits ?? 0) && (
                <Button label="Recarregar na loja" variant="ghost" onPress={() => router.push("/loja" as Href)} />
              )}
            </Card>
          </>
        )}
        <ErrorText>{error}</ErrorText>
        {error.toLowerCase().includes("crédito") && (
          <Button label="Ir pra loja" variant="ghost" onPress={() => router.push("/loja" as Href)} />
        )}
        <View style={{ flexDirection: "row", gap: 12 }}>
          {step > 1 && (
            <View style={{ flex: 1 }}>
              <Button
                label="Voltar"
                variant="ghost"
                disabled={loading}
                onPress={() => {
                  setError("");
                  setStep(step - 1);
                }}
              />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Button
              label={step < 3 ? "Continuar" : loading ? "Analisando os autos..." : "⚖️ Julgar o caso"}
              loading={loading && mode === "duelo"}
              onPress={() => (step < 3 ? next() : void submit())}
            />
          </View>
        </View>
      </Screen>
      {/* outside the ScrollView so it covers the whole screen */}
      <JudgingOverlay visible={loading && mode === "rapido"} />
    </>
  );
}
