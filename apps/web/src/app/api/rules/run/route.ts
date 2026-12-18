import { NextResponse } from "next/server";
import { ensureWebSchema } from "@/server/db/schema";
import { getUserSession } from "@/server/auth/session";
import { evaluateUserRules } from "@/server/engine/evaluator";

export async function POST() {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const stats = await evaluateUserRules(session.id);
  return NextResponse.json({ ok: true, stats });
}
