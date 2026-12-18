import { NextResponse } from "next/server";
import { ensureWebSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getUserSession } from "@/server/auth/session";

export async function GET() {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const logs = await query<Record<string, unknown>[]>(
    "SELECT * FROM fb_bot_logs WHERE user_id = ? ORDER BY id DESC LIMIT 100",
    [session.id],
  );
  return NextResponse.json({ ok: true, logs });
}
