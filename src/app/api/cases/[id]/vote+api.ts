import { getCase, rest } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { HttpError, route, toPublic, visiblyPublic } from "@/lib/server/cases";

// POST /api/cases/:id/vote { side?: "a"|"b"|null, funny?: boolean } -> { case, myVote }
// One row per user per case; sending a field changes only that field.
export const POST = route(async (request: Request, { id }: Record<string, string>) => {
  const user = await requireUser(request);
  const b = await request.json().catch(() => ({}));
  const row = await getCase(id);
  if (!row || !visiblyPublic(row)) throw new HttpError(404, "Caso não encontrado");

  const vote: Record<string, unknown> = { case_id: id, user_id: user.id };
  if ("side" in b) {
    if (b.side !== null && b.side !== "a" && b.side !== "b") throw new HttpError(400, "Voto inválido");
    vote.side = b.side;
  }
  if ("funny" in b) vote.funny = !!b.funny;

  const [saved] = await rest("votes?on_conflict=case_id,user_id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify(vote),
  });
  const fresh = await getCase(id); // counters updated by trigger
  return Response.json({ case: toPublic(fresh!), myVote: { side: saved.side, funny: saved.funny } });
});
