// Client-side calls to our API routes. Relative URLs work on web; native resolves them via the expo-router `origin`.
// Sends the login token when there is one (login is optional).
import { accessToken } from "./auth";
import type { AdminData, CaseSummary, CaseView, MeData, Profile, PublicCase, Role } from "./types";

async function call<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const token = await accessToken();
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...(init?.json !== undefined && { method: init.method ?? "POST", body: JSON.stringify(init.json) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? "Algo deu errado. Tente de novo."), { status: res.status });
  return data as T;
}

export type NewCase = {
  title: string;
  category: string;
  judge: string;
  mode: string;
  nameA: string;
  nameB: string;
  storyA: string;
  storyB?: string;
};

// Tokens: `t` = invite token (side B), `dono` = owner token (side A).
export type CaseTokens = { t?: string; dono?: string };

export const createCase = (body: NewCase) =>
  call<{ case: PublicCase; ownerToken: string; inviteToken?: string }>("/api/cases", { json: body });

export const fetchCase = (id: string, tokens: CaseTokens = {}) => {
  const qs = new URLSearchParams(Object.entries(tokens).filter(([, v]) => v) as [string, string][]).toString();
  return call<CaseView>(`/api/cases/${id}${qs ? `?${qs}` : ""}`);
};

export const answerCase = (id: string, token: string, storyB: string) =>
  call<{ case: PublicCase }>(`/api/cases/${id}`, { json: { token, storyB } });

export const setPublic = (id: string, tokens: CaseTokens, isPublic: boolean) =>
  call<{ case: PublicCase }>(`/api/cases/${id}/publish`, { json: { ...tokens, public: isPublic } });

export const vote = (id: string, v: { side?: Role | null; funny?: boolean }) =>
  call<{ case: PublicCase; myVote: { side: Role | null; funny: boolean } }>(`/api/cases/${id}/vote`, { json: v });

export const reportCase = (id: string, reason: string) =>
  call<{ ok: true }>(`/api/cases/${id}/report`, { json: { reason } });

export const fetchPublic = (sort: "engracados" | "recentes", page = 0) =>
  call<{ cases: CaseSummary[] }>(`/api/public?sort=${sort}&page=${page}`);

export const fetchMe = () => call<MeData>("/api/me");

export const deleteMe = () => call<{ ok: true }>("/api/me", { method: "DELETE" });

export const updateMe = (displayName: string) =>
  call<{ profile: Profile }>("/api/me", { method: "PATCH", json: { displayName } });

export const fetchAdmin = () => call<AdminData>("/api/admin");

export const adminAction = (action: "ocultar" | "mostrar" | "ignorar" | "banir" | "apagar", ids: { caseId?: string; reportId?: number }) =>
  call<{ ok: true }>("/api/admin", { json: { action, ...ids } });

// Public base URL for share links (set EXPO_PUBLIC_SITE_URL in production; on web falls back to current origin).
export const siteUrl = () =>
  process.env.EXPO_PUBLIC_SITE_URL || (typeof window !== "undefined" && window.location ? window.location.origin : "");
