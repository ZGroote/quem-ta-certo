import { getCase, rest, SERVICE_KEY } from "@/lib/server/db";
import { HttpError, oneOf, route } from "@/lib/server/cases";

// POST /api/cases/:id/jury { token, side: "a"|"b", voterKey } -> { juryA, juryB, mySide }
// Júri popular: friends with the jury link vote without an account. One vote per device (voterKey is a random
// id the app keeps on the device; we store only a peppered hash). Changing your vote is allowed.
export const POST = route(async (request: Request, { id }: Record<string, string>) => {
  const b = await request.json().catch(() => ({}));
  const row = await getCase(id);
  if (!row || row.status !== "julgado" || !row.jury_token || b.token !== row.jury_token) {
    throw new HttpError(403, "Link do júri inválido");
  }
  const side = oneOf(b.side, ["a", "b"] as const, "Voto");
  const key = typeof b.voterKey === "string" ? b.voterKey.slice(0, 100) : "";
  if (key.length < 16) throw new HttpError(400, "Aparelho não identificado");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${SERVICE_KEY.slice(-16)}:${id}:${key}`));
  const voter_key = Array.from(new Uint8Array(digest), (x) => x.toString(16).padStart(2, "0")).join("");

  await rest("jury_votes?on_conflict=case_id,voter_key", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ case_id: id, voter_key, side }),
  });
  const [fresh] = await rest<{ jury_a: number; jury_b: number }[]>(`cases?id=eq.${id}&select=jury_a,jury_b`);
  return Response.json({ juryA: fresh.jury_a, juryB: fresh.jury_b, mySide: side });
});
