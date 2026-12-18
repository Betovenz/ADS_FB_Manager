import { NextRequest, NextResponse } from "next/server";
import { ensureWebSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getUserSession } from "@/server/auth/session";
import { createMetaCampaign } from "@/server/meta/client";
import { syncAccountCampaigns } from "@/server/engine/evaluator";

export async function POST(request: NextRequest) {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const body = await request.json().catch(() => ({}));
  const fbAccountId = Number(body.fb_account_id ?? 0);
  const name = String(body.name ?? "").trim();
  const objective = String(body.objective ?? "OUTCOME_SALES").trim();
  const dailyBudget = Number(body.daily_budget ?? 0);
  const status = body.status === "ACTIVE" ? "ACTIVE" : "PAUSED";

  if (!fbAccountId || !name || !Number.isFinite(dailyBudget) || dailyBudget <= 0) {
    return NextResponse.json({ ok: false, error: "กรุณากรอกชื่อแคมเปญและงบประมาณรายวันให้ถูกต้อง" }, { status: 400 });
  }

  const accounts = await query<{ id: number; ad_account_id: string; access_token: string }[]>(
    "SELECT id, ad_account_id, access_token FROM fb_ad_accounts WHERE id = ? AND user_id = ? LIMIT 1",
    [fbAccountId, session.id],
  );
  if (accounts.length === 0) return NextResponse.json({ ok: false, error: "ไม่พบบัญชี Meta Ads" }, { status: 404 });

  const created = await createMetaCampaign(accounts[0].access_token, accounts[0].ad_account_id, {
    name,
    objective,
    dailyBudgetMajor: dailyBudget,
    status,
  });
  if (!created.ok) return NextResponse.json({ ok: false, error: created.error }, { status: 400 });

  await query(
    "INSERT INTO fb_bot_logs (user_id, rule_id, level, action, message) VALUES (?, NULL, 'success', 'create_campaign', ?)",
    [session.id, `สร้างแคมเปญ "${name}" (${created.campaignId}) งบ ${dailyBudget}/วัน สำเร็จ`],
  );
  await syncAccountCampaigns(session.id, accounts[0].id).catch(() => undefined);

  return NextResponse.json({ ok: true, campaign_id: created.campaignId });
}
