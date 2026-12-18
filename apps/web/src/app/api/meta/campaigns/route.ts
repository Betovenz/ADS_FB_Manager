import { NextRequest, NextResponse } from "next/server";
import { ensureWebSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getUserSession } from "@/server/auth/session";

export async function GET(request: NextRequest) {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureWebSchema();

  const accountId = request.nextUrl.searchParams.get("account_id");
  const campaigns = await query<Record<string, unknown>[]>(
    accountId
      ? "SELECT * FROM fb_campaign_snapshots WHERE user_id = ? AND fb_account_id = ? ORDER BY spend DESC, id DESC"
      : "SELECT * FROM fb_campaign_snapshots WHERE user_id = ? ORDER BY spend DESC, id DESC",
    accountId ? [session.id, Number(accountId)] : [session.id],
  );
  return NextResponse.json({ ok: true, campaigns });
}
