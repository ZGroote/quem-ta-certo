import { count, rest, SERVICE_KEY, SUPABASE_URL, type CaseRow } from "@/lib/server/db";
import { requireUser, type User } from "@/lib/server/auth";
import { isReservedName } from "@/lib/server/sanitize";
import { isPlus } from "@/lib/server/billing";
import { HttpError, LIMITS, route, SUMMARY_COLS, text, toSummary } from "@/lib/server/cases";
import type { JudgeId, MeData, Profile, ProfileStats } from "@/lib/types";

const toProfile = (u: User, createdAt = ""): Profile => ({
  id: u.id,
  email: u.email,
  displayName: u.profile.display_name,
  isAdmin: u.profile.is_admin,
  createdAt,
  credits: u.profile.credits,
  plus: isPlus(u.profile),
});

// GET /api/me -> MeData   (cases I opened or answered while logged in, plus my stats)
// ponytail: stats come from my latest 200 cases; move to SQL aggregates if anyone gets past that.
export const GET = route(async (request: Request) => {
  const user = await requireUser(request);
  const [rows, votosDados, [p]] = await Promise.all([
    rest<CaseRow[]>(
      `cases?or=(owner_id.eq.${user.id},answerer_id.eq.${user.id})&select=${SUMMARY_COLS},judge,owner_id,is_public,hidden&order=created_at.desc&limit=200`,
    ),
    count(`votes?select=case_id&user_id=eq.${user.id}`),
    rest(`profiles?id=eq.${user.id}&select=created_at`),
  ]);

  const judges: Record<string, number> = {};
  const stats: ProfileStats = { abertos: 0, respondidos: 0, vitorias: 0, derrotas: 0, votosDados, risadas: 0, publicados: 0, juizFavorito: null };
  const cases = rows.map((r) => {
    const role = r.owner_id === user.id ? ("a" as const) : ("b" as const);
    if (role === "a") {
      stats.abertos++;
      judges[r.judge] = (judges[r.judge] ?? 0) + 1;
    } else stats.respondidos++;
    const pct = r.verdict?.pctA;
    if (pct != null && pct !== 50) (role === "a" ? pct > 50 : pct < 50) ? stats.vitorias++ : stats.derrotas++;
    if (r.is_public && !r.hidden) {
      stats.publicados++;
      stats.risadas += r.funny_count ?? 0;
    }
    return { ...toSummary(r), role };
  });
  stats.juizFavorito = (Object.entries(judges).sort((a, b) => b[1] - a[1])[0]?.[0] as JudgeId) ?? null;

  const data: MeData = { profile: toProfile(user, p?.created_at), stats, cases };
  return Response.json(data);
});

// PATCH /api/me { displayName } -> { profile }
export const PATCH = route(async (request: Request) => {
  const user = await requireUser(request);
  const b = await request.json().catch(() => ({}));
  const display_name = text(b.displayName, "Nome", LIMITS.name);
  if (isReservedName(display_name)) throw new HttpError(400, "Esse nome é reservado. Escolha outro.");
  await rest(`profiles?id=eq.${user.id}`, { method: "PATCH", body: JSON.stringify({ display_name }) });
  return Response.json({ profile: { ...toProfile(user), displayName: display_name } });
});

// DELETE /api/me -> { ok }   Account deletion (LGPD + App Store requirement).
// Cases I opened are deleted; in cases I only answered, the other person keeps their case (my link to it is cut).
// Votes and profile go away with the auth user (on delete cascade).
export const DELETE = route(async (request: Request) => {
  const user = await requireUser(request);
  await rest(`cases?owner_id=eq.${user.id}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${user.id}`, {
    method: "DELETE",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  if (!res.ok) throw new HttpError(500, "Não deu pra excluir a conta agora. Tente de novo.");
  return Response.json({ ok: true });
});
