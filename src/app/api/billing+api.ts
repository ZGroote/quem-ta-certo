import { rest } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { billingInfo, createPurchase, fulfillPurchase, isPlus, product, spend, testMode, unlockedJudges } from "@/lib/server/billing";
import { HttpError, oneOf, route } from "@/lib/server/cases";
import { COSTS, isPremiumJudge, JUDGES, type JudgeId } from "@/lib/types";

// GET /api/billing -> BillingInfo (balance, Plus, unlocked judges, test mode)
export const GET = route(async (request: Request) => {
  const user = await requireUser(request);
  return Response.json(await billingInfo(user.id, user.profile));
});

// POST /api/billing
//   { action: "checkout", product }      -> { purchaseId, testMode }   creates a pending purchase
//   { action: "test-pay", purchaseId }   -> BillingInfo                 test mode only: simulates the provider's "paid"
//   { action: "unlock", judge }          -> BillingInfo                 spend credits to unlock a paid judge forever
export const POST = route(async (request: Request) => {
  const user = await requireUser(request);
  const b = await request.json().catch(() => ({}));
  const action = oneOf(b.action, ["checkout", "test-pay", "unlock"] as const, "Ação");

  if (action === "checkout") {
    const p = product(b.product);
    if (!testMode()) throw new HttpError(503, "Pagamentos ainda não estão disponíveis.");
    const purchaseId = await createPurchase(user.id, p.id);
    return Response.json({ purchaseId, testMode: true });
  }

  if (action === "test-pay") {
    if (!testMode()) throw new HttpError(403, "Modo de teste desligado.");
    const [pur] = await rest<{ user_id: string }[]>(`purchases?id=eq.${encodeURIComponent(String(b.purchaseId))}&select=user_id`);
    if (!pur || pur.user_id !== user.id) throw new HttpError(404, "Compra não encontrada");
    await fulfillPurchase(String(b.purchaseId));
  }

  if (action === "unlock") {
    const judge = oneOf(b.judge, JUDGES.map((j) => j.id) as JudgeId[], "Juiz");
    if (!isPremiumJudge(judge)) throw new HttpError(400, "Esse juiz já é grátis.");
    if (isPlus(user.profile)) throw new HttpError(400, "Com o Quem Tá Certo+ todos os juízes já estão liberados.");
    if (!(await unlockedJudges(user.id)).includes(judge)) {
      await spend(user.id, COSTS.unlockJudge, "desbloqueio_juiz", judge);
      await rest("user_judges", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ user_id: user.id, judge }) });
    }
  }

  const [fresh] = await rest(`profiles?id=eq.${user.id}&select=*`);
  return Response.json(await billingInfo(user.id, fresh));
});
