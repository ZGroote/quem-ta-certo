// Server-only. Talks to Supabase PostgREST with the service-role key. All tables have RLS on and no
// policies, so the browser can never read them directly; every access goes through our API routes.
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
  char_a?: import("../types").CharacterId | null;
  char_b?: import("../types").CharacterId | null;
  story_a: string;
  story_b: string | null;
  invite_token: string;
  owner_token: string | null;
  owner_id: string | null;
  answerer_id: string | null;
  status: CaseStatus;
  verdict: Verdict | null;
  public_a?: boolean;
  public_b?: boolean;
  is_public?: boolean;
  hidden?: boolean;
  votes_a?: number;
  votes_b?: number;
  funny_count?: number;
  report_count?: number;
  tier?: "padrao" | "premium";
  jury_tech_requested?: boolean;
  jury_tech?: import("../types").JuryTechVote[] | null;
  jury_token?: string | null;
  jury_a?: number;
  jury_b?: number;
};

export type ProfileRow = {
  id: string;
  display_name: string | null;
  is_admin: boolean;
  banned: boolean;
  credits: number;
  plan: "free" | "plus";
  plan_until: string | null;
};

export const SUPABASE_URL = process.env.SUPABASE_URL!;
export const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function rest<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  if (!SUPABASE_URL || !SERVICE_KEY) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing in .env.local");
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...init.headers,
    },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  const body = await res.text(); // "return=minimal" writes come back with an empty body
  return (body ? JSON.parse(body) : null) as T;
}

// Row count without fetching rows (PostgREST HEAD + count=exact).
export async function count(path: string): Promise<number> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: "HEAD",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, Prefer: "count=exact" },
  });
  return Number(res.headers.get("content-range")?.split("/")[1] ?? 0);
}

const q = encodeURIComponent;

export async function insertCase(row: Omit<CaseRow, "public_a" | "public_b">): Promise<CaseRow> {
  const [saved] = await rest("cases", { method: "POST", body: JSON.stringify(row) });
  return saved;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getCase(id: string): Promise<CaseRow | null> {
  if (!UUID.test(id)) return null; // malformed link = not found (Postgres would 400 on a bad uuid)
  const rows = await rest(`cases?id=eq.${q(id)}&select=*`);
  return rows[0] ?? null;
}

export async function updateCase(id: string, patch: Partial<CaseRow>, extraFilter = ""): Promise<CaseRow | null> {
  const rows = await rest(`cases?id=eq.${q(id)}${extraFilter}`, { method: "PATCH", body: JSON.stringify(patch) });
  return rows[0] ?? null;
}

// Only updates while still "aguardando", so two simultaneous answers can't both get judged.
export const completeCase = (id: string, patch: Partial<CaseRow>) => updateCase(id, patch, "&status=eq.aguardando");

export async function getProfile(id: string): Promise<ProfileRow | null> {
  const rows = await rest(`profiles?id=eq.${q(id)}&select=*`);
  return rows[0] ?? null;
}

// Postgres function call (PostgREST RPC). Errors raised in SQL come back as 4xx with the message.
export async function rpc<T = any>(fn: string, args: Record<string, unknown>): Promise<T> {
  return rest<T>(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });
}
