// Server-only. Login is optional: routes call currentUser() and get null for anonymous visitors.
import { getProfile, SERVICE_KEY, SUPABASE_URL, type ProfileRow } from "./db";
import { HttpError } from "./cases";

export type User = { id: string; email: string | null; profile: ProfileRow };

export async function currentUser(request: Request): Promise<User | null> {
  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) return null;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null; // expired/invalid session = anonymous
  const u = await res.json();
  const profile = await getProfile(u.id);
  if (!profile) return null;
  return { id: u.id, email: u.email ?? null, profile };
}

export async function requireUser(request: Request): Promise<User> {
  const user = await currentUser(request);
  if (!user) throw new HttpError(401, "Entre na sua conta para fazer isso.");
  if (user.profile.banned) throw new HttpError(403, "Sua conta foi suspensa.");
  return user;
}

export async function requireAdmin(request: Request): Promise<User> {
  const user = await requireUser(request);
  if (!user.profile.is_admin) throw new HttpError(403, "Só administradores.");
  return user;
}
