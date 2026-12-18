import { NextRequest, NextResponse } from "next/server";
import { ensureWebSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getUserSession } from "@/server/auth/session";

export async function GET() {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const rules = await query<Record<string, unknown>[]>(
    "SELECT * FROM fb_campaign_rules WHERE user_id = ? ORDER BY id DESC",
    [session.id],
  );
  return NextResponse.json({ ok: true, rules });
}

export async function POST(request: NextRequest) {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const body = await request.json().catch(() => ({}));
  const fbAccountId = Number(body.fb_account_id ?? 0);
  const name = String(body.name ?? "").trim();
  const ruleType = body.rule_type === "scale_budget" ? "scale_budget" : "stop_loss";
  const targetCampaignId = body.target_campaign_id ? String(body.target_campaign_id).trim() : null;
  const cooldownMinutes = Math.max(5, Number(body.cooldown_minutes ?? 30));
  const dryRun = body.dry_run === false ? 0 : 1;

  if (!fbAccountId || !name) {
    return NextResponse.json({ ok: false, error: "กรุณาระบุชื่อกฎและบัญชี Meta Ads" }, { status: 400 });
  }

  const conditionJson = JSON.stringify(body.condition ?? {});
  const actionJson = JSON.stringify(body.action ?? {});

  await query(
    `INSERT INTO fb_campaign_rules
      (user_id, fb_account_id, name, rule_type, target_campaign_id, condition_json, action_json, cooldown_minutes, dry_run, enabled)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [session.id, fbAccountId, name, ruleType, targetCampaignId, conditionJson, actionJson, cooldownMinutes, dryRun],
  );

  return NextResponse.json({ ok: true });
}
