// Server-only. In-app notifications (badge + banner). Push/e-mail can hook in here later.
import { rest } from "./db";

export async function notify(userId: string, caseId: string | null, kind: string, title: string) {
  try {
    await rest("notifications", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ user_id: userId, case_id: caseId, kind, title: title.slice(0, 200) }),
    });
  } catch (e) {
    console.error("[notify]", e); // a failed notification must never break the verdict
  }
}
