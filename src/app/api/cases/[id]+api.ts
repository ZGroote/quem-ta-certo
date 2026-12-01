import { completeCase, getCase } from "@/lib/server/db";
import { judgeCase } from "@/lib/server/judge";
import { errorResponse, LIMITS, text, toPublic } from "@/lib/server/cases";

const notFound = () => Response.json({ error: "Caso não encontrado" }, { status: 404 });

// GET /api/cases/:id?t=<invite> -> { case, canAnswer }
export async function GET(request: Request, { id }: Record<string, string>) {
  try {
    const row = await getCase(id);
    if (!row) return notFound();
    const t = new URL(request.url).searchParams.get("t");
    return Response.json({ case: toPublic(row), canAnswer: row.status === "aguardando" && t === row.invite_token });
  } catch (e) {
    return errorResponse(e);
  }
}

// POST /api/cases/:id { token, storyB } -> { case }  (the invited side answers, then the judge rules)
export async function POST(request: Request, { id }: Record<string, string>) {
  try {
    const b = await request.json().catch(() => ({}));
    const row = await getCase(id);
    if (!row) return notFound();
    if (row.status !== "aguardando") return Response.json({ case: toPublic(row) });
    if (b.token !== row.invite_token) return Response.json({ error: "Link de convite inválido" }, { status: 403 });

    const story_b = text(b.storyB, "Sua versão", LIMITS.story);
    const verdict = await judgeCase({ ...row, story_b });
    const saved = await completeCase(id, { story_b, verdict, status: "julgado" });
    return Response.json({ case: toPublic(saved ?? (await getCase(id))!) });
  } catch (e) {
    return errorResponse(e);
  }
}
