import { getCase, updateCase } from "@/lib/server/db";
import { currentUser } from "@/lib/server/auth";
import { HttpError, roleOf, route, toPublic } from "@/lib/server/cases";

// POST /api/cases/:id/publish { t?, dono?, public: boolean } -> { case }
// Each side authorizes for itself; the case is public only when both did (duels only).
export const POST = route(async (request: Request, { id }: Record<string, string>) => {
  const b = await request.json().catch(() => ({}));
  const row = await getCase(id);
  if (!row) throw new HttpError(404, "Caso não encontrado");
  if (row.mode !== "duelo") throw new HttpError(400, "Só casos no modo Duelo podem ir pro Tribunal do Povo.");
  if (row.status !== "julgado") throw new HttpError(400, "Espere o veredito sair.");
  const mod = row.verdict?.moderacao;
  if (b.public && mod && mod !== "ok") {
    throw new HttpError(400, "Esse caso toca em assunto sensível, então ele fica só entre vocês dois e não vai pro Tribunal do Povo.");
  }
  const user = await currentUser(request);
  const role = roleOf(row, { t: b.t, dono: b.dono, userId: user?.id });
  if (!role) throw new HttpError(403, "Só quem participou do caso pode autorizar.");

  const saved = await updateCase(id, role === "a" ? { public_a: !!b.public } : { public_b: !!b.public });
  return Response.json({ case: toPublic(saved!) });
});
