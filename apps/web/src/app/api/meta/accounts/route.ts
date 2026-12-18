import { NextRequest, NextResponse } from "next/server";
import { ensureWebSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getUserSession } from "@/server/auth/session";
import { verifyMetaToken } from "@/server/meta/client";

export async function GET() {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const accounts = await query<Record<string, unknown>[]>(
    "SELECT id, account_name, ad_account_id, currency, account_status, last_synced_at, created_at FROM fb_ad_accounts WHERE user_id = ? ORDER BY id DESC",
    [session.id],
  );
  return NextResponse.json({ ok: true, accounts });
}

export async function POST(request: NextRequest) {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const body = await request.json().catch(() => ({}));
  const accessToken = String(body.access_token ?? "").trim();
  const customName = String(body.account_name ?? "").trim();
  if (!accessToken) {
    return NextResponse.json({ ok: false, error: "กรุณากรอก Meta Access Token" }, { status: 400 });
  }

  const verified = await verifyMetaToken(accessToken);
  if (!verified.ok || !verified.accounts || verified.accounts.length === 0) {
    return NextResponse.json({ ok: false, error: verified.error ?? "ไม่พบบัญชีโฆษณาจาก Token นี้" }, { status: 400 });
  }

  const first = verified.accounts[0];
  await query(
    "INSERT INTO fb_ad_accounts (user_id, account_name, ad_account_id, access_token, currency, account_status, last_synced_at) VALUES (?, ?, ?, ?, ?, ?, NOW())",
    [session.id, customName || first.name, first.id, accessToken, first.currency ?? "THB", first.account_status === 1 ? "active" : "inactive"],
  );
  return NextResponse.json({ ok: true, discovered: verified.accounts.length });
}
