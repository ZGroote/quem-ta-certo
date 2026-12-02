// Server-only: validation, errors and row -> public shapes.
import { CATEGORIES, JUDGES, LIMITS, MODES, type CaseSummary, type PublicCase, type Role } from "../types";
import type { CaseRow } from "./db";
import { clean, hasLink } from "./sanitize";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
const bad = (msg: string) => new HttpError(400, msg);

// All user text: invisible/control chars stripped, whitespace normalized, length capped, no links (anti-spam).
export function text(v: unknown, field: string, max: number, opts: { multiline?: boolean } = {}): string {
  const s = typeof v === "string" ? clean(v, !!opts.multiline) : "";
  if (!s) throw bad(`Preencha: ${field}`);
  if (s.length > max) throw bad(`${field} pode ter no máximo ${max} caracteres`);
  if (hasLink(s)) throw bad(`${field}: links não são permitidos`);
  return s;
}

export function oneOf<T extends string>(v: unknown, allowed: readonly T[], field: string): T {
  if (!allowed.includes(v as T)) throw bad(`${field} inválido`);
  return v as T;
}

export const judgeIds = JUDGES.map((j) => j.id);
export const modeIds = MODES.map((m) => m.id);
export const categories = CATEGORIES;
export { LIMITS };

export const newToken = () => crypto.randomUUID().replace(/-/g, "");

// Which side is the viewer: invite token = B, owner token = A, or matched by login.
export function roleOf(r: CaseRow, opts: { t?: string | null; dono?: string | null; userId?: string | null }): Role | null {
  if (opts.dono && r.owner_token && opts.dono === r.owner_token) return "a";
  if (opts.userId && opts.userId === r.owner_id) return "a";
  if (opts.t && opts.t === r.invite_token && r.status === "julgado") return "b";
  if (opts.userId && opts.userId === r.answerer_id) return "b";
  return null;
}

export const visiblyPublic = (r: CaseRow) => !!r.is_public && !r.hidden;

export function toPublic(r: CaseRow): PublicCase {
  const judged = r.status === "julgado";
  const pub = visiblyPublic(r);
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    judge: r.judge,
    mode: r.mode,
    nameA: r.name_a,
    nameB: r.name_b,
    charA: r.char_a ?? null,
    charB: r.char_b ?? null,
    status: r.status,
    createdAt: r.created_at ?? "",
    ...(judged && { storyA: r.story_a, storyB: r.story_b ?? "", verdict: r.verdict ?? undefined }),
    publicA: !!r.public_a,
    publicB: !!r.public_b,
    isPublic: pub,
    votesA: pub ? r.votes_a ?? 0 : 0,
    votesB: pub ? r.votes_b ?? 0 : 0,
    funnyCount: pub ? r.funny_count ?? 0 : 0,
    tier: r.tier ?? "padrao",
    juryTechRequested: !!r.jury_tech_requested,
    ...(judged && r.jury_tech && { juryTech: r.jury_tech }),
    juryA: r.jury_a ?? 0,
    juryB: r.jury_b ?? 0,
  };
}

export const SUMMARY_COLS = "id,title,category,mode,status,name_a,name_b,verdict,votes_a,votes_b,funny_count,created_at";

export function toSummary(r: CaseRow): CaseSummary {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    mode: r.mode,
    status: r.status,
    nameA: r.name_a,
    nameB: r.name_b,
    pctA: r.verdict?.pctA ?? null,
    frase: r.verdict?.frase ?? null,
    votesA: r.votes_a ?? 0,
    votesB: r.votes_b ?? 0,
    funnyCount: r.funny_count ?? 0,
    createdAt: r.created_at ?? "",
  };
}

export function errorResponse(e: unknown) {
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  console.error(e);
  return Response.json({ error: "O juiz tropeçou no martelo. Tente de novo em instantes." }, { status: 500 });
}

// Wraps a route handler so every thrown error becomes a JSON response.
export const route =
  <A extends unknown[]>(fn: (...args: A) => Promise<Response>) =>
  async (...args: A) => {
    try {
      return await fn(...args);
    } catch (e) {
      return errorResponse(e);
    }
  };
