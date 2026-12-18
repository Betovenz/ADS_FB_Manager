import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ensureAdminSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getAdminSession, hashSecret } from "@/server/auth/session";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureAdminSchema();

  const users = await query<Record<string, unknown>[]>(
    `SELECT u.id, u.username, u.display_name, u.role, u.package_name, u.starts_at, u.expires_at, u.status,
            l.license_key_display
     FROM app_users u
     LEFT JOIN license_keys l ON l.user_id = u.id
     ORDER BY u.id DESC`,
  );
  const licenses = await query<Record<string, unknown>[]>("SELECT * FROM license_keys ORDER BY id DESC");
  return NextResponse.json({ ok: true, users, licenses });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureAdminSchema();

  const body = await request.json().catch(() => ({}));
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "").trim();
  const displayName = String(body.display_name ?? username).trim();
  const packageName = String(body.package_name ?? "standard").trim();
  const startsAt = body.starts_at ? String(body.starts_at).slice(0, 10) : null;
  const expiresAt = body.expires_at ? String(body.expires_at).slice(0, 10) : null;
  const status = String(body.status ?? "active").trim();
  const rawLicense = String(body.license_key ?? "").trim() || `FB-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  if (!username || !password) {
    return NextResponse.json({ ok: false, error: "กรุณากรอก Username และ Password" }, { status: 400 });
  }

  await query(
    "INSERT INTO app_users (username, display_name, password_hash, role, package_name, starts_at, expires_at, status) VALUES (?, ?, ?, 'user', ?, ?, ?, ?)",
    [username, displayName, hashSecret(password), packageName, startsAt, expiresAt, status],
  );
  const created = await query<{ id: number }[]>("SELECT id FROM app_users WHERE username = ? LIMIT 1", [username]);
  const pkgRows = await query<{ max_accounts: number }[]>("SELECT max_accounts FROM packages WHERE code = ? LIMIT 1", [packageName]);
  const maxAccounts = pkgRows[0]?.max_accounts ?? 2;

  await query(
    "INSERT INTO license_keys (user_id, label, license_hash, license_key_display, package_name, starts_at, expires_at, max_accounts, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [created[0].id, `${displayName} License`, hashSecret(rawLicense), rawLicense, packageName, startsAt, expiresAt, maxAccounts, status],
  );

  return NextResponse.json({ ok: true });
}
