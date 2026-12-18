import { NextRequest, NextResponse } from "next/server";
import { ensureWebSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getUserSession } from "@/server/auth/session";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  if (typeof body.enabled === "boolean") {
    await query("UPDATE fb_campaign_rules SET enabled = ? WHERE id = ? AND user_id = ?", [body.enabled ? 1 : 0, Number(id), session.id]);
  }
  if (typeof body.dry_run === "boolean") {
    await query("UPDATE fb_campaign_rules SET dry_run = ? WHERE id = ? AND user_id = ?", [body.dry_run ? 1 : 0, Number(id), session.id]);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const { id } = await context.params;
  await query("DELETE FROM fb_campaign_rules WHERE id = ? AND user_id = ?", [Number(id), session.id]);
  return NextResponse.json({ ok: true });
}
