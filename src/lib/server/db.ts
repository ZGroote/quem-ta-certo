// Server-only. Talks to Supabase PostgREST with the service-role key (table has RLS on and no policies,
// so the browser can never read it directly). Without SUPABASE_URL it falls back to memory for local dev.
import type { Category, CaseStatus, JudgeId, ModeId, Verdict } from "../types";

export type CaseRow = {
  id: string;
  created_at?: string;
  title: string;
  category: Category;
  judge: JudgeId;
  mode: ModeId;
  name_a: string;
  name_b: string;
  story_a: string;
  story_b: string | null;
  invite_token: string;
  status: CaseStatus;
  verdict: Verdict | null;
};

const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// ponytail: in-memory store when Supabase isn't configured; dev only, lost on restart.
const mem: Map<string, CaseRow> = ((globalThis as any).__qtcCases ??= new Map());

async function rest(path: string, init: RequestInit = {}) {
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: KEY!,
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...init.headers,
    },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return res.json();
}

export async function insertCase(row: CaseRow): Promise<CaseRow> {
  if (!URL_) return mem.set(row.id, row).get(row.id)!;
  const [saved] = await rest("cases", { method: "POST", body: JSON.stringify(row) });
  return saved;
}

export async function getCase(id: string): Promise<CaseRow | null> {
  if (!URL_) return mem.get(id) ?? null;
  const rows = await rest(`cases?id=eq.${encodeURIComponent(id)}&select=*`);
  return rows[0] ?? null;
}

// Only updates while still "aguardando", so two simultaneous answers can't both get judged.
export async function completeCase(id: string, patch: Partial<CaseRow>): Promise<CaseRow | null> {
  if (!URL_) {
    const row = mem.get(id);
    if (!row || row.status !== "aguardando") return null;
    return mem.set(id, { ...row, ...patch }).get(id)!;
  }
  const rows = await rest(`cases?id=eq.${encodeURIComponent(id)}&status=eq.aguardando`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return rows[0] ?? null;
}
