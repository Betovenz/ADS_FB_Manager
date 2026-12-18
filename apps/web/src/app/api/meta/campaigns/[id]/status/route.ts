import { NextRequest, NextResponse } from "next/server";
import { ensureWebSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getUserSession } from "@/server/auth/session";
import { updateMetaCampaignStatus } from "@/server/meta/client";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const nextStatus = body.status === "ACTIVE" ? "ACTIVE" : "PAUSED";

  const rows = await query<{ id: number; fb_account_id: number; campaign_id: string; campaign_name: string }[]>(
    "SELECT id, fb_account_id, campaign_id, campaign_name FROM fb_campaign_snapshots WHERE user_id = ? AND campaign_id = ? LIMIT 1",
    [session.id, id],
  );
  if (rows.length === 0) return NextResponse.json({ ok: false, error: "ไม่พบแคมเปญ" }, { status: 404 });

  const accounts = await query<{ access_token: string }[]>(
    "SELECT access_token FROM fb_ad_accounts WHERE id = ? AND user_id = ? LIMIT 1",
    [rows[0].fb_account_id, session.id],
  );
  if (accounts.length === 0) return NextResponse.json({ ok: false, error: "ไม่พบบัญชีโฆษณา" }, { status: 404 });

  const updated = await updateMetaCampaignStatus(accounts[0].access_token, rows[0].campaign_id, nextStatus);
  if (!updated.ok) return NextResponse.json({ ok: false, error: updated.error }, { status: 400 });

  await query("UPDATE fb_campaign_snapshots SET status = ? WHERE id = ?", [nextStatus, rows[0].id]);
  await query(
    "INSERT INTO fb_bot_logs (user_id, rule_id, level, action, message) VALUES (?, NULL, 'info', 'manual_status', ?)",
    [session.id, `สั่งเปลี่ยนสถานะ "${rows[0].campaign_name}" เป็น ${nextStatus}`],
  );
  return NextResponse.json({ ok: true, status: nextStatus });
}
