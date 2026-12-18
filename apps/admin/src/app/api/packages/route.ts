import { NextRequest, NextResponse } from "next/server";
import { ensureAdminSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getAdminSession } from "@/server/auth/session";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureAdminSchema();
  const packages = await query<Record<string, unknown>[]>("SELECT * FROM packages ORDER BY price_thb ASC");
  return NextResponse.json({ ok: true, packages });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureAdminSchema();
  const body = await request.json().catch(() => ({}));
  const code = String(body.code ?? "").trim();
  const name = String(body.name ?? "").trim();
  if (!code || !name) return NextResponse.json({ ok: false, error: "กรุณากรอกรหัสและชื่อแพ็กเกจ" }, { status: 400 });

  await query(
    `INSERT INTO packages (code, name, price_thb, duration_days, max_accounts, max_campaigns, details, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), price_thb = VALUES(price_thb), duration_days = VALUES(duration_days), max_accounts = VALUES(max_accounts), max_campaigns = VALUES(max_campaigns), details = VALUES(details), status = VALUES(status)`,
    [
      code,
      name,
      Number(body.price_thb ?? 0),
      Number(body.duration_days ?? 30),
      Number(body.max_accounts ?? 1),
      Number(body.max_campaigns ?? 10),
      String(body.details ?? ""),
      String(body.status ?? "active"),
    ],
  );
  return NextResponse.json({ ok: true });
}
