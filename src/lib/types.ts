// Shared between client and server. Server-only fields (stories before judging, invite token) never leave the API.

export const CATEGORIES = ["Casais", "Amigos", "Família", "Trabalho", "Outros"] as const;
export const CATEGORY_EMOJI: Record<(typeof CATEGORIES)[number], string> = {
  Casais: "👩‍❤️‍👨",
  Amigos: "🤝",
  Família: "👨‍👩‍👧",
  Trabalho: "💼",
  Outros: "✨",
};
export const JUDGES = [
  { id: "engracado", label: "Engraçado", emoji: "😂", desc: "Stand-up de toga: piada em cada frase." },
  { id: "serio", label: "Sério", emoji: "👨‍⚖️", desc: "Pompa de tribunal: \"Vistos e analisados os autos...\"" },
  { id: "sem-filtro", label: "Sem filtro", emoji: "🔥", desc: "Sincerão: fala na lata, sem rodeio." },
  { id: "dramatico", label: "Dramático", emoji: "🎭", desc: "Novela das nove: tragédia e reviravolta." },
  { id: "brasileiro", label: "Brasileiro", emoji: "🇧🇷", desc: "Tiozão do churrasco: gíria e pagode." },
] as const;
export const MODES = [
  { id: "rapido", label: "Rápido", emoji: "⚡", hint: "Você conta os dois lados" },
  { id: "duelo", label: "Duelo", emoji: "🥊", hint: "A outra pessoa conta a versão dela" },
] as const;

export type Category = (typeof CATEGORIES)[number];
export type JudgeId = (typeof JUDGES)[number]["id"];
export type ModeId = (typeof MODES)[number]["id"];

export type Verdict = {
  analiseA: string;
  analiseB: string;
  pctA: number; // 0-100, pctB = 100 - pctA
  veredito: string;
  justificativa: string;
  sentenca: string;
  sugestao: string;
  frase: string; // short quote for the share card
  moderacao?: "ok" | "sensivel" | "bloquear"; // set by the judge; only "ok" (or legacy undefined) can go public
};

export type CaseStatus = "aguardando" | "julgado";

// What GET /api/cases/:id returns
export type PublicCase = {
  id: string;
  title: string;
  category: Category;
  judge: JudgeId;
  mode: ModeId;
  nameA: string;
  nameB: string;
  status: CaseStatus;
  createdAt: string;
  storyA?: string; // only once judged
  storyB?: string;
  verdict?: Verdict;
  publicA: boolean; // each side's consent to show it in the public area
  publicB: boolean;
  isPublic: boolean; // both consented, duel only, not hidden by moderation
  votesA: number; // community votes (public cases only)
  votesB: number;
  funnyCount: number;
};

export type Role = "a" | "b";

// GET /api/cases/:id
export type CaseView = {
  case: PublicCase;
  role: Role | null; // which side the viewer is (by token or login)
  canAnswer: boolean;
  inviteToken?: string; // only for side A, to (re)share the invite
  myVote?: { side: Role | null; funny: boolean };
};

// Item in public lists, profile and history
export type CaseSummary = {
  id: string;
  title: string;
  category: Category;
  mode: ModeId;
  status: CaseStatus;
  nameA: string;
  nameB: string;
  pctA: number | null;
  frase: string | null;
  votesA: number;
  votesB: number;
  funnyCount: number;
  createdAt: string;
};

export type Profile = { id: string; email: string | null; displayName: string | null; isAdmin: boolean; createdAt: string };

// GET /api/me
export type ProfileStats = {
  abertos: number; // cases I opened
  respondidos: number; // cases I answered as the invited side
  vitorias: number; // judged cases where my side got > 50%
  derrotas: number;
  votosDados: number; // community votes I cast
  risadas: number; // 😂 received on my public cases
  publicados: number; // my cases in the Tribunal do Povo
  juizFavorito: JudgeId | null;
};
export type MeData = { profile: Profile; stats: ProfileStats; cases: (CaseSummary & { role: Role })[] };

// Device-local history entry (works without login). The token proves which side you are.
export type HistoryEntry = { id: string; title: string; role: Role; token: string; nameA: string; nameB: string; createdAt: string };

export type AdminReport = { id: number; reason: string; createdAt: string; case: CaseSummary & { hidden: boolean; reportCount: number } };
export type AdminData = {
  stats: { total: number; today: number; public: number; hidden: number; users: number };
  reports: AdminReport[];
};

export const REPORT_REASONS = ["Ofensivo ou discurso de ódio", "Expõe alguém sem permissão", "Violência ou assédio", "Spam", "Outro"] as const;

export const LIMITS = { title: 80, name: 30, story: 2000 };
