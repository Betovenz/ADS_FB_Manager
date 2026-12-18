import { NextRequest, NextResponse } from "next/server";
import { ensureAdminSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { ADMIN_SESSION_COOKIE, hashSecret, signSession } from "@/server/auth/session";

export async function POST(request: NextRequest) {
  await ensureAdminSchema();
  const body = await request.json().catch(() => ({}));
  const licenseKey = String(body.license_key ?? "").trim();
  if (!licenseKey) {
    return NextResponse.json({ ok: false, error: "กรุณากรอก License Key หลังบ้าน" }, { status: 400 });
  }

  const rows = await query<{ id: number; username: string; display_name: string; role: string }[]>(
    `SELECT u.id, u.username, u.display_name, u.role
     FROM license_keys l
     INNER JOIN app_users u ON u.id = l.user_id
     WHERE l.license_hash = ? AND l.status = 'active' AND u.role = 'admin' AND u.status = 'active'
     LIMIT 1`,
    [hashSecret(licenseKey)],
  );

  if (rows.length === 0) {
    return NextResponse.json({ ok: false, error: "License Key หลังบ้านไม่ถูกต้อง" }, { status: 401 });
  }

  const admin = rows[0];
  const sessionPayload = {
    id: admin.id,
    username: admin.username,
    display_name: admin.display_name,
    role: "admin" as const,
  };
  const token = signSession(sessionPayload);
  const response = NextResponse.json({ ok: true, session: sessionPayload });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
