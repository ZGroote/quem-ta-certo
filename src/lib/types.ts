// Shared between client and server. Server-only fields (stories before judging, invite token) never leave the API.

export const CATEGORIES = ["Casais", "Amigos", "Família", "Trabalho", "Outros"] as const;
export const JUDGES = [
  { id: "engracado", label: "Engraçado", emoji: "😂" },
  { id: "serio", label: "Sério", emoji: "👨‍⚖️" },
  { id: "sem-filtro", label: "Sem filtro", emoji: "🔥" },
  { id: "dramatico", label: "Dramático", emoji: "🎭" },
  { id: "brasileiro", label: "Brasileiro", emoji: "🇧🇷" },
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
  storyA?: string; // only once judged
  storyB?: string;
  verdict?: Verdict;
};

export const LIMITS = { title: 80, name: 30, story: 2000 };
