import { insertCase } from "@/lib/server/db";
import { judgeCase } from "@/lib/server/judge";
import { categories, errorResponse, judgeIds, LIMITS, modeIds, oneOf, text, toPublic } from "@/lib/server/cases";

// POST /api/cases -> { case, inviteToken? }
// "rapido": creator tells both sides, judged right away. "duelo": returns an invite token for the other side.
export async function POST(request: Request) {
  try {
    const b = await request.json().catch(() => ({}));
    const mode = oneOf(b.mode, modeIds, "Modo");
    const base = {
      title: text(b.title, "Título do caso", LIMITS.title),
      category: oneOf(b.category, categories, "Categoria"),
      judge: oneOf(b.judge, judgeIds, "Juiz"),
      mode,
      name_a: text(b.nameA, "Seu nome", LIMITS.name),
      name_b: text(b.nameB, "Nome da outra pessoa", LIMITS.name),
      story_a: text(b.storyA, "Sua versão", LIMITS.story),
    };
    const id = crypto.randomUUID();
    const invite_token = crypto.randomUUID().replace(/-/g, "");

    if (mode === "rapido") {
      const story_b = text(b.storyB, "A versão da outra pessoa", LIMITS.story);
      const verdict = await judgeCase({ ...base, story_b });
      const row = await insertCase({ id, ...base, story_b, invite_token, status: "julgado", verdict });
      return Response.json({ case: toPublic(row) });
    }

    const row = await insertCase({ id, ...base, story_b: null, invite_token, status: "aguardando", verdict: null });
    return Response.json({ case: toPublic(row), inviteToken: invite_token });
  } catch (e) {
    return errorResponse(e);
  }
}
