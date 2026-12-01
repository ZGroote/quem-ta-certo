// Server-only. Credits, Plus plan and purchases. Payments are simulated until a provider is connected:
// a real provider's webhook will call fulfillPurchase() exactly like the test route does.
import { rest, rpc, type ProfileRow } from "./db";
import { HttpError } from "./cases";
import { isPremiumJudge, PRODUCTS, type BillingInfo, type JudgeId, type ProductId } from "../types";

export const isPlus = (p: Pick<ProfileRow, "plan" | "plan_until">) =>
  p.plan === "plus" && !!p.plan_until && new Date(p.plan_until) > new Date();

export const testMode = () => process.env.BILLING_TEST_MODE === "true";

export async function unlockedJudges(userId: string): Promise<JudgeId[]> {
  const rows = await rest<{ judge: JudgeId }[]>(`user_judges?user_id=eq.${userId}&select=judge`);
  return rows.map((r) => r.judge);
}

export async function billingInfo(userId: string, profile: ProfileRow): Promise<BillingInfo> {
  return {
    credits: profile.credits,
    plus: isPlus(profile),
    planUntil: profile.plan_until,
    unlockedJudges: await unlockedJudges(userId),
    testMode: testMode(),
  };
}

export async function canUseJudge(userId: string, profile: ProfileRow, judge: JudgeId) {
  if (!isPremiumJudge(judge) || isPlus(profile)) return true;
  return (await unlockedJudges(userId)).includes(judge);
}

// Atomic in Postgres: never negative, never spent twice.
export async function spend(userId: string, amount: number, reason: string, ref: string): Promise<number> {
  if (amount <= 0) return -1;
  try {
    return await rpc<number>("spend_credits", { uid: userId, amount, why: reason, ref });
  } catch (e) {
    if (String(e).includes("saldo_insuficiente")) throw new HttpError(402, "Créditos insuficientes. Recarregue na loja 🪙");
    throw e;
  }
}

export const grant = (userId: string, amount: number, reason: string, ref: string) =>
  rpc<number>("grant_credits", { uid: userId, amount, why: reason, ref });

export function product(id: unknown) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) throw new HttpError(400, "Produto inválido");
  return p;
}

export async function createPurchase(userId: string, productId: ProductId) {
  const p = product(productId);
  const [row] = await rest<{ id: string }[]>("purchases", {
    method: "POST",
    body: JSON.stringify({ user_id: userId, product: p.id, amount_cents: p.priceCents, provider: testMode() ? "teste" : "pendente" }),
  });
  return row.id;
}

// Idempotent: only the call that flips pending -> paid grants anything (safe against webhook retries).
export async function fulfillPurchase(purchaseId: string) {
  const [pur] = await rest<{ id: string; user_id: string; product: ProductId }[]>(
    `purchases?id=eq.${encodeURIComponent(purchaseId)}&status=eq.pending`,
    { method: "PATCH", body: JSON.stringify({ status: "paid", paid_at: new Date().toISOString() }) },
  );
  if (!pur) return false;
  const p = product(pur.product);
  if (p.kind === "plan") {
    const [prof] = await rest<ProfileRow[]>(`profiles?id=eq.${pur.user_id}&select=plan,plan_until`);
    const base = prof && isPlus(prof) ? new Date(prof.plan_until!) : new Date();
    const until = new Date(base.getTime() + 30 * 24 * 3600 * 1000).toISOString();
    await rest(`profiles?id=eq.${pur.user_id}`, { method: "PATCH", body: JSON.stringify({ plan: "plus", plan_until: until }) });
  }
  await grant(pur.user_id, p.credits, p.kind === "plan" ? "plus_mensal" : "compra", pur.id);
  return true;
}
