import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import CaseListItem from "@/components/CaseListItem";
import { Body, Button, Card, ErrorText, Heading, Muted, Screen, Title } from "@/components/ui";
import { adminAction, fetchAdmin } from "@/lib/api";
import { useSession } from "@/lib/auth";
import { colors, fonts } from "@/lib/theme";
import type { AdminData } from "@/lib/types";

export default function AdminScreen() {
  const { session, ready } = useSession();
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setForbidden(false);
    try {
      const res = await fetchAdmin();
      setData(res);
    } catch (e) {
      if ((e as { status?: number })?.status === 403) {
        setForbidden(true);
      } else {
        setError(e instanceof Error ? e.message : "Não deu pra carregar o painel.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && session) void load();
  }, [ready, session, load]);

  async function runAction(
    key: string,
    action: "ocultar" | "mostrar" | "ignorar" | "banir" | "apagar",
    ids: { caseId?: string; reportId?: number },
    needsConfirm = false,
  ) {
    if (needsConfirm && confirmKey !== key) {
      setConfirmKey(key);
      return;
    }
    setConfirmKey(null);
    setBusyKey(key);
    setError("");
    try {
      await adminAction(action, ids);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra executar a ação.");
    } finally {
      setBusyKey(null);
    }
  }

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
        <Title>Painel Admin</Title>
        <Muted>Entre com sua conta de administrador para continuar.</Muted>
        <Button label="Entrar" onPress={() => router.push(`/entrar?volta=${encodeURIComponent("/admin")}` as Href)} />
      </Screen>
    );
  }

  if (forbidden) {
    return (
      <Screen center>
        <Title>Acesso restrito</Title>
        <Muted>Área só para administradores</Muted>
        <Button label="Voltar ao início" variant="ghost" onPress={() => router.replace("/" as Href)} />
      </Screen>
    );
  }

  const stats = data
    ? [
        { label: "Casos", value: data.stats.total },
        { label: "Hoje", value: data.stats.today },
        { label: "Públicos", value: data.stats.public },
        { label: "Ocultos", value: data.stats.hidden },
        { label: "Usuários", value: data.stats.users },
      ]
    : [];

  return (
    <Screen>
      <Title>Painel Admin</Title>
      <Button label="Atualizar" variant="ghost" loading={loading} onPress={() => void load()} />
      <ErrorText>{error}</ErrorText>

      {data ? (
        <>
          <View style={s.statsGrid}>
            {stats.map((st) => (
              <View key={st.label} style={s.statCell}>
                <Card>
                  <Text style={s.statValue}>{st.value}</Text>
                  <Muted>{st.label}</Muted>
                </Card>
              </View>
            ))}
          </View>

          <Heading>{`Denúncias abertas (${data.reports.length})`}</Heading>

          {data.reports.length === 0 ? (
            <Card>
              <Muted>Nenhuma denúncia aberta por aqui 🎉</Muted>
            </Card>
          ) : (
            data.reports.map((r) => {
              const toggleKey = `toggle-${r.id}`;
              const ignoreKey = `ignore-${r.id}`;
              const banKey = `ban-${r.id}`;
              const delKey = `del-${r.id}`;
              return (
                <Card key={r.id}>
                  <CaseListItem c={r.case} href={`/caso/${r.case.id}`} />
                  <Body>{`Motivo: ${r.reason}`}</Body>
                  <Muted>
                    {`${r.case.reportCount} ${r.case.reportCount === 1 ? "denúncia" : "denúncias"} • ${r.case.hidden ? "Oculto" : "Visível"}`}
                  </Muted>
                  <View style={s.actions}>
                    <Button
                      label={r.case.hidden ? "Mostrar" : "Ocultar"}
                      variant="ghost"
                      loading={busyKey === toggleKey}
                      disabled={Boolean(busyKey)}
                      onPress={() =>
                        void runAction(toggleKey, r.case.hidden ? "mostrar" : "ocultar", { caseId: r.case.id })
                      }
                    />
                    <Button
                      label="Ignorar denúncia"
                      variant="ghost"
                      loading={busyKey === ignoreKey}
                      disabled={Boolean(busyKey)}
                      onPress={() => void runAction(ignoreKey, "ignorar", { reportId: r.id })}
                    />
                    <Button
                      label={confirmKey === banKey ? "Toque de novo para banir autor" : "Banir autor"}
                      variant={confirmKey === banKey ? "primary" : "ghost"}
                      loading={busyKey === banKey}
                      disabled={Boolean(busyKey)}
                      onPress={() => void runAction(banKey, "banir", { caseId: r.case.id }, true)}
                    />
                    <Button
                      label={confirmKey === delKey ? "Toque de novo para apagar" : "Apagar"}
                      variant={confirmKey === delKey ? "primary" : "ghost"}
                      loading={busyKey === delKey}
                      disabled={Boolean(busyKey)}
                      onPress={() => void runAction(delKey, "apagar", { caseId: r.case.id }, true)}
                    />
                  </View>
                </Card>
              );
            })
          )}
        </>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  statCell: {
    flex: 1,
    minWidth: 110,
  },
  statValue: {
    color: colors.text,
    fontSize: 26,
    fontFamily: fonts.black,
    textAlign: "center",
  },
  actions: {
    gap: 8,
  },
});
