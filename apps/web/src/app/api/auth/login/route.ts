import { NextRequest, NextResponse } from "next/server";
import { ensureWebSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { WEB_SESSION_COOKIE, hashSecret, signSession } from "@/server/auth/session";

export async function POST(request: NextRequest) {
  await ensureWebSchema();
  const body = await request.json().catch(() => ({}));
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "").trim();

  if (!username || !password) {
    return NextResponse.json({ ok: false, error: "กรุณากรอกชื่อผู้ใช้และรหัสผ่าน" }, { status: 400 });
  }

  const rows = await query<{ id: number; username: string; display_name: string; password_hash: string | null; role: string; package_name: string | null; status: string }[]>(
    "SELECT id, username, display_name, password_hash, role, package_name, status FROM app_users WHERE username = ? LIMIT 1",
    [username],
  );

  const user = rows[0];
  if (!user || user.status !== "active" || user.password_hash !== hashSecret(password)) {
    return NextResponse.json({ ok: false, error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" }, { status: 401 });
  }

  const sessionPayload = {
    id: user.id,
    username: user.username,
    display_name: user.display_name,
    role: user.role,
    package_name: user.package_name,
  };
  const token = signSession(sessionPayload);
  const response = NextResponse.json({ ok: true, session: sessionPayload });
  response.cookies.set(WEB_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
