import { useCallback, useEffect, useState } from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import * as Clipboard from "expo-clipboard";
import CaseListItem from "@/components/CaseListItem";
import { Pill } from "@/components/motion";
import { Body, Button, Card, Chip, ErrorText, Field, Heading, Muted, Screen, Title } from "@/components/ui";
import { deleteMe, fetchMe, siteUrl, updateMe } from "@/lib/api";
import { signOut, useSession } from "@/lib/auth";
import { colors, fonts, radius } from "@/lib/theme";
import { JUDGES, type MeData } from "@/lib/types";

type CaseFilter = "todos" | "abri" | "respondi" | "ganhei" | "perdi";

const FILTERS: { id: CaseFilter; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "abri", label: "Abri" },
  { id: "respondi", label: "Respondi" },
  { id: "ganhei", label: "Ganhei" },
  { id: "perdi", label: "Perdi" },
];

const PERKS = [
  "🏛️ Votar e reagir no Tribunal do Povo",
  "📢 Publicar seus casos para o povo julgar",
  "☁️ Ver seu histórico em qualquer aparelho",
  "🏆 Desbloquear conquistas e placar de vitórias",
];

function getInitials(name?: string | null, email?: string | null): string {
  const src = (name?.trim() || email?.split("@")[0] || "JU").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

function formatSince(iso?: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  } catch {
    return "";
  }
}

function SettingRow({
  icon,
  label,
  onPress,
  danger,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.settingRow, pressed && { opacity: 0.65 }]}
    >
      <Text style={s.settingIcon}>{icon}</Text>
      <Text style={[s.settingLabel, danger && s.settingDanger]}>{label}</Text>
      <Text style={[s.settingChevron, danger && s.settingDanger]}>›</Text>
    </Pressable>
  );
}

export default function Perfil() {
  const { session, ready } = useSession();
  const [data, setData] = useState<MeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);

  const [filter, setFilter] = useState<CaseFilter>("todos");
  const [inviteCopied, setInviteCopied] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchMe();
      setData(res);
      setNameInput(res.profile.displayName ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra carregar seu perfil.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && session) {
      void load();
    } else if (ready && !session) {
      setData(null);
      setEditingName(false);
      setConfirmDelete(false);
    }
  }, [ready, session, load]);

  async function saveName() {
    setSavingName(true);
    setError("");
    try {
      const r = await updateMe(nameInput.trim());
      setData((prev) => (prev ? { ...prev, profile: r.profile } : prev));
      setEditingName(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra salvar seu nome.");
    } finally {
      setSavingName(false);
    }
  }

  async function inviteFriends() {
    const url = siteUrl();
    const message = `Vem resolver tretas no Quem Tá Certo? ⚖️ ${url}`;
    try {
      await Share.share({ message });
    } catch {
      await Clipboard.setStringAsync(url || message);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2500);
    }
  }

  async function handleSignOut() {
    setError("");
    await signOut();
    setData(null);
    setConfirmDelete(false);
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    setError("");
    try {
      await deleteMe();
      await signOut();
      setData(null);
      setConfirmDelete(false);
      router.replace("/" as Href);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra excluir sua conta.");
    } finally {
      setDeleting(false);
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
      <Screen>
        <Card>
          <View style={s.guestHero}>
            <Text style={s.guestScale} accessibilityElementsHidden>
              ⚖️
            </Text>
            <Title accent="te espera">Seu perfil de juiz(a)</Title>
            <View style={s.perksList}>
              {PERKS.map((p) => (
                <Body key={p}>{p}</Body>
              ))}
            </View>
          </View>
          <Button label="Entrar" onPress={() => router.push("/entrar?volta=%2Fperfil" as Href)} />
        </Card>

        <Heading>Configurações</Heading>
        <Card>
          <SettingRow
            icon="📨"
            label={inviteCopied ? "Link copiado!" : "Convidar amigos"}
            onPress={() => void inviteFriends()}
          />
          <View style={s.divider} />
          <SettingRow icon="📜" label="Histórico deste aparelho" onPress={() => router.push("/historico" as Href)} />
          <View style={s.divider} />
          <SettingRow icon="📄" label="Termos de uso" onPress={() => router.push("/termos" as Href)} />
          <View style={s.divider} />
          <SettingRow icon="🔒" label="Privacidade" onPress={() => router.push("/privacidade" as Href)} />
        </Card>
      </Screen>
    );
  }

  const profile = data?.profile;
  const stats = data?.stats;
  const cases = data?.cases ?? [];

  const displayName = profile?.displayName?.trim() || profile?.email?.split("@")[0] || "Juiz(a)";
  const email = profile?.email ?? session.user.email ?? "";
  const since = formatSince(profile?.createdAt);

  const vitorias = stats?.vitorias ?? 0;
  const derrotas = stats?.derrotas ?? 0;
  const totalJudged = vitorias + derrotas;
  const winRate = totalJudged > 0 ? Math.round((vitorias / totalJudged) * 100) : 0;

  const favJudge = stats?.juizFavorito ? JUDGES.find((j) => j.id === stats.juizFavorito) : null;

  const statItems = [
    { label: "Casos abertos", value: String(stats?.abertos ?? 0) },
    { label: "Respondidos", value: String(stats?.respondidos ?? 0) },
    { label: "Votos dados", value: String(stats?.votosDados ?? 0) },
    { label: "😂 Risadas recebidas", value: String(stats?.risadas ?? 0) },
    { label: "🏛️ No Tribunal", value: String(stats?.publicados ?? 0) },
    { label: "Juiz favorito", value: favJudge ? `${favJudge.emoji} ${favJudge.label}` : "—" },
  ];

  const achievements = [
    { label: "🎉 Primeira treta", unlocked: (stats?.abertos ?? 0) >= 1 },
    { label: "🥊 Duelista", unlocked: (stats?.respondidos ?? 0) >= 1 },
    { label: "🏆 Invicto", unlocked: vitorias >= 3 && derrotas === 0 },
    { label: "😂 Comediante", unlocked: (stats?.risadas ?? 0) >= 10 },
    { label: "🏛️ Voz do povo", unlocked: (stats?.votosDados ?? 0) >= 10 },
    { label: "⚖️ Juiz experiente", unlocked: (stats?.abertos ?? 0) + (stats?.respondidos ?? 0) >= 10 },
  ];
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const filteredCases = cases.filter((c) => {
    if (filter === "abri") return c.role === "a";
    if (filter === "respondi") return c.role === "b";
    if (filter === "ganhei") {
      return (c.role === "a" && c.pctA !== null && c.pctA > 50) || (c.role === "b" && c.pctA !== null && c.pctA < 50);
    }
    if (filter === "perdi") {
      return (c.role === "a" && c.pctA !== null && c.pctA < 50) || (c.role === "b" && c.pctA !== null && c.pctA > 50);
    }
    return true;
  });

  return (
    <Screen>
      <ErrorText>{error}</ErrorText>
      {loading && !data ? <Muted>Carregando seu perfil...</Muted> : null}

      <Card>
        <View style={s.headerCenter}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{getInitials(profile?.displayName, email)}</Text>
          </View>

          {editingName ? (
            <View style={s.editBox}>
              <Field label="Seu nome" value={nameInput} onChangeText={setNameInput} maxLength={40} />
              <View style={s.editActions}>
                <View style={s.flex1}>
                  <Button label="Salvar" loading={savingName} onPress={() => void saveName()} />
                </View>
                <View style={s.flex1}>
                  <Button
                    label="Cancelar"
                    variant="ghost"
                    disabled={savingName}
                    onPress={() => {
                      setNameInput(profile?.displayName ?? "");
                      setEditingName(false);
                    }}
                  />
                </View>
              </View>
            </View>
          ) : (
            <View style={s.nameRow}>
              <Text style={s.displayName}>{displayName}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Editar nome"
                onPress={() => setEditingName(true)}
                style={s.editBtn}
              >
                <Text style={s.editIcon}>✏️</Text>
              </Pressable>
            </View>
          )}

          {email ? <Muted>{email}</Muted> : null}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Muted>{profile?.credits ?? 0} créditos</Muted>
            {profile?.plus ? <Pill label="Plus" tone="success" /> : null}
          </View>
          {since ? <Muted>{`No tribunal desde ${since}`}</Muted> : null}

          {profile?.isAdmin ? (
            <View style={s.adminBadge}>
              <Text style={s.adminBadgeText}>🛡️ Admin</Text>
            </View>
          ) : null}
        </View>
      </Card>

      <Card>
        <Heading>Placar</Heading>
        {totalJudged === 0 ? (
          <Muted>Nenhum julgamento ainda. Abra seu primeiro caso e descubra se você tá certo!</Muted>
        ) : (
          <View style={s.scoreBlock}>
            <View style={s.scoreRow}>
              <Text style={s.scoreText}>
                <Text style={s.sideA}>{`${vitorias} vitórias`}</Text>
                {" x "}
                <Text style={s.sideB}>{`${derrotas} derrotas`}</Text>
              </Text>
              <Text style={s.winRate}>{`${winRate}% de aproveitamento`}</Text>
            </View>
            <View style={s.barTrack}>
              {vitorias > 0 ? <View style={[s.barA, { flex: vitorias }]} /> : null}
              {derrotas > 0 ? <View style={[s.barB, { flex: derrotas }]} /> : null}
            </View>
          </View>
        )}
      </Card>

      <View style={s.statsGrid}>
        {statItems.map((item) => (
          <View key={item.label} style={s.statCell}>
            <Card>
              <Text style={s.statValue} numberOfLines={1}>
                {item.value}
              </Text>
              <Muted>{item.label}</Muted>
            </Card>
          </View>
        ))}
      </View>

      <Card>
        <View style={s.sectionHead}>
          <Heading>Conquistas</Heading>
          <Muted>{`${unlockedCount} de 6 desbloqueadas`}</Muted>
        </View>
        <View style={s.badgeGrid}>
          {achievements.map((a) => (
            <View key={a.label} style={[s.badge, !a.unlocked && s.badgeLocked]}>
              <Text style={s.badgeText}>{a.unlocked ? a.label : `🔒 ${a.label}`}</Text>
            </View>
          ))}
        </View>
      </Card>

      <View style={s.sectionGap}>
        <Heading>Meus casos</Heading>
        <View style={s.chips}>
          {FILTERS.map((f) => (
            <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => setFilter(f.id)} />
          ))}
        </View>
        {filteredCases.length > 0 ? (
          filteredCases.map((c) => <CaseListItem key={c.id} c={c} href={`/caso/${c.id}`} />)
        ) : (
          <Card>
            <Muted>Nenhum caso encontrado nesse filtro.</Muted>
            <Button label="Abrir caso" onPress={() => router.push("/novo" as Href)} />
          </Card>
        )}
      </View>

      <Heading>Configurações</Heading>
      <Card>
        <SettingRow icon="💎" label="Loja e créditos" onPress={() => router.push("/loja" as Href)} />
        <View style={s.divider} />
        <SettingRow
          icon="📨"
          label={inviteCopied ? "Link copiado!" : "Convidar amigos"}
          onPress={() => void inviteFriends()}
        />
        <View style={s.divider} />
        <SettingRow icon="📜" label="Histórico deste aparelho" onPress={() => router.push("/historico" as Href)} />
        {profile?.isAdmin ? (
          <>
            <View style={s.divider} />
            <SettingRow icon="🛡️" label="Painel admin" onPress={() => router.push("/admin" as Href)} />
          </>
        ) : null}
        <View style={s.divider} />
        <SettingRow icon="📄" label="Termos de uso" onPress={() => router.push("/termos" as Href)} />
        <View style={s.divider} />
        <SettingRow icon="🔒" label="Privacidade" onPress={() => router.push("/privacidade" as Href)} />
        <View style={s.divider} />
        <SettingRow icon="🚪" label="Sair" onPress={() => void handleSignOut()} />
        <View style={s.divider} />
        <SettingRow icon="🗑️" label="Excluir minha conta" danger onPress={() => setConfirmDelete((v) => !v)} />
      </Card>

      {confirmDelete ? (
        <Card>
          <Heading>Excluir conta</Heading>
          <Body>
            Isso apaga sua conta, seus votos e os casos que você abriu. Casos em que você só respondeu continuam com
            quem abriu. Não dá pra desfazer.
          </Body>
          <Button label="Excluir de vez" loading={deleting} onPress={() => void handleDeleteAccount()} />
          <Button label="Cancelar" variant="ghost" disabled={deleting} onPress={() => setConfirmDelete(false)} />
        </Card>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  guestHero: {
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
  guestScale: {
    fontSize: 56,
    lineHeight: 64,
  },
  perksList: {
    alignSelf: "stretch",
    gap: 8,
    marginTop: 4,
  },
  headerCenter: {
    alignItems: "center",
    gap: 6,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.accentStrong,
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  avatarText: {
    color: colors.text,
    fontSize: 28,
    fontFamily: fonts.black,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  displayName: {
    color: colors.text,
    fontSize: 24,
    fontFamily: fonts.black,
    textAlign: "center",
  },
  editBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  editIcon: {
    fontSize: 16,
  },
  editBox: {
    width: "100%",
    gap: 12,
    marginTop: 4,
  },
  editActions: {
    flexDirection: "row",
    gap: 8,
  },
  flex1: {
    flex: 1,
  },
  adminBadge: {
    marginTop: 4,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.glow,
  },
  adminBadgeText: {
    color: colors.text,
    fontSize: 12,
    fontFamily: fonts.extrabold,
  },
  scoreBlock: {
    gap: 12,
  },
  scoreRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  scoreText: {
    color: colors.text,
    fontSize: 16,
    fontFamily: fonts.extrabold,
  },
  sideA: {
    color: colors.sideA,
    fontFamily: fonts.extrabold,
  },
  sideB: {
    color: colors.sideB,
    fontFamily: fonts.extrabold,
  },
  winRate: {
    color: colors.accent,
    fontSize: 14,
    fontFamily: fonts.extrabold,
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
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statCell: {
    width: "48%",
    flexGrow: 1,
  },
  statValue: {
    color: colors.text,
    fontSize: 22,
    fontFamily: fonts.black,
    textAlign: "center",
  },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  badgeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  badge: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  badgeLocked: {
    opacity: 0.35,
    borderColor: colors.border,
  },
  badgeText: {
    color: colors.text,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
  sectionGap: {
    gap: 12,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingVertical: 8,
    gap: 12,
  },
  settingIcon: {
    fontSize: 18,
    width: 24,
    textAlign: "center",
  },
  settingLabel: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  settingChevron: {
    color: colors.muted,
    fontSize: 22,
    fontFamily: fonts.bold,
    lineHeight: 24,
  },
  settingDanger: {
    color: colors.sideB,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
});
