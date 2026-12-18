import { NextRequest, NextResponse } from "next/server";
import { ensureAdminSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getAdminSession } from "@/server/auth/session";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureAdminSchema();

  const notifications = await query<Record<string, unknown>[]>("SELECT * FROM app_notifications ORDER BY id DESC LIMIT 50");
  return NextResponse.json({ ok: true, notifications });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureAdminSchema();

  const body = await request.json().catch(() => ({}));
  const title = String(body.title ?? "").trim();
  const content = String(body.body ?? "").trim();
  const severity = String(body.severity ?? "info").trim();
  if (!title || !content) return NextResponse.json({ ok: false, error: "กรุณากรอกหัวข้อและข้อความประกาศ" }, { status: 400 });

  await query("INSERT INTO app_notifications (title, body, severity, target_role) VALUES (?, ?, ?, 'all')", [title, content, severity]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureAdminSchema();

  const id = Number(request.nextUrl.searchParams.get("id") ?? 0);
  if (id > 0) await query("DELETE FROM app_notifications WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
