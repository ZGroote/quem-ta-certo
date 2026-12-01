import { useEffect, useState } from "react";
import { router, type Href } from "expo-router";
import { Button, ErrorText, Field, Heading, Muted, Screen, Title } from "@/components/ui";
import CaseListItem from "@/components/CaseListItem";
import { fetchMe, updateMe } from "@/lib/api";
import { signOut, useSession } from "@/lib/auth";
import type { CaseSummary, Profile } from "@/lib/types";

export default function Perfil() {
  const { session, ready } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!session) return;
    let active = true;
    fetchMe()
      .then((r) => {
        if (active) {
          setProfile(r.profile);
          setName(r.profile.displayName ?? "");
          setCases(r.cases);
        }
      })
      .catch((e) => active && setError(e instanceof Error ? e.message : "Não deu pra carregar seu perfil."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [session]);
  async function save() {
    setLoading(true);
    setError("");
    try {
      const r = await updateMe(name);
      setProfile(r.profile);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra salvar.");
    } finally {
      setLoading(false);
    }
  }
  if (!ready)
    return (
      <Screen>
        <Muted>Carregando...</Muted>
      </Screen>
    );
  if (!session)
    return (
      <Screen>
        <Title>Seu perfil</Title>
        <Muted>Entre pra votar, denunciar, salvar seu nome e ver seus casos em qualquer aparelho.</Muted>
        <Button label="Entrar" onPress={() => router.push("/entrar?volta=%2Fperfil" as Href)} />
      </Screen>
    );
  return (
    <Screen>
      <Title>Seu perfil</Title>
      <Muted>{profile?.email ?? session.user.email}</Muted>
      <Field label="Seu nome" value={name} onChangeText={setName} maxLength={40} />
      <Button label={loading ? "Salvando..." : "Salvar"} loading={loading} onPress={() => void save()} />
      {profile?.isAdmin && <Button label="⚖️ Painel admin" onPress={() => router.push("/admin" as Href)} />}
      <Heading>Meus casos</Heading>
      {cases.length ? (
        cases.map((c) => <CaseListItem key={c.id} c={c} href={`/caso/${c.id}`} />)
      ) : (
        <>
          <Muted>Nenhum caso ainda</Muted>
          <Button label="Abrir caso" onPress={() => router.push("/novo" as Href)} />
        </>
      )}
      <ErrorText>{error}</ErrorText>
      <Button label="Sair" variant="ghost" onPress={() => void signOut().then(() => router.replace("/" as Href))} />
    </Screen>
  );
}
