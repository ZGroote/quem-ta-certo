// Client-side calls to our API routes. Relative URLs work on web; native resolves them via the expo-router `origin`.
import type { PublicCase } from "./types";

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { headers: { "Content-Type": "application/json" }, ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Algo deu errado. Tente de novo.");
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

export const createCase = (body: NewCase) =>
  call<{ case: PublicCase; inviteToken?: string }>("/api/cases", { method: "POST", body: JSON.stringify(body) });

export const fetchCase = (id: string, token?: string) =>
  call<{ case: PublicCase; canAnswer: boolean }>(`/api/cases/${id}${token ? `?t=${token}` : ""}`);

export const answerCase = (id: string, token: string, storyB: string) =>
  call<{ case: PublicCase }>(`/api/cases/${id}`, { method: "POST", body: JSON.stringify({ token, storyB }) });

// Public base URL for share links (set EXPO_PUBLIC_SITE_URL in production; on web falls back to current origin).
export const siteUrl = () =>
  process.env.EXPO_PUBLIC_SITE_URL ?? (typeof window !== "undefined" && window.location ? window.location.origin : "");
