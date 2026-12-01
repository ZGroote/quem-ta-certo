// Server-only: validation and row -> public shape.
import { CATEGORIES, JUDGES, LIMITS, MODES, type PublicCase } from "../types";
import type { CaseRow } from "./db";

export class BadInput extends Error {}

export function text(v: unknown, field: string, max: number): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) throw new BadInput(`Preencha: ${field}`);
  if (s.length > max) throw new BadInput(`${field} pode ter no máximo ${max} caracteres`);
  return s;
}

export function oneOf<T extends string>(v: unknown, allowed: readonly T[], field: string): T {
  if (!allowed.includes(v as T)) throw new BadInput(`${field} inválido`);
  return v as T;
}

export const judgeIds = JUDGES.map((j) => j.id);
export const modeIds = MODES.map((m) => m.id);
export const categories = CATEGORIES;
export { LIMITS };

export function toPublic(r: CaseRow): PublicCase {
  const judged = r.status === "julgado";
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    judge: r.judge,
    mode: r.mode,
    nameA: r.name_a,
    nameB: r.name_b,
    status: r.status,
    ...(judged && { storyA: r.story_a, storyB: r.story_b ?? "", verdict: r.verdict ?? undefined }),
  };
}

export function errorResponse(e: unknown) {
  if (e instanceof BadInput) return Response.json({ error: e.message }, { status: 400 });
  console.error(e);
  return Response.json({ error: "O juiz tropeçou no martelo. Tente de novo em instantes." }, { status: 500 });
}
