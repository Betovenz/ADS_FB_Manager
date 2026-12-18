import { NextResponse } from "next/server";
import { ensureWebSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getUserSession } from "@/server/auth/session";

export async function GET() {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const notifications = await query<Record<string, unknown>[]>(
    "SELECT id, title, body, severity, created_at FROM app_notifications ORDER BY id DESC LIMIT 10",
  ).catch(() => []);
  return NextResponse.json({ ok: true, notifications });
}
