import { NextRequest, NextResponse } from "next/server";
import { ensureAdminSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { getAdminSession, hashSecret } from "@/server/auth/session";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureAdminSchema();

  const { id } = await context.params;
  const userId = Number(id);
  const body = await request.json().catch(() => ({}));

  const displayName = String(body.display_name ?? "").trim();
  const packageName = String(body.package_name ?? "standard").trim();
  const status = String(body.status ?? "active").trim();
  const password = String(body.password ?? "").trim();
  const licenseKey = String(body.license_key ?? "").trim();

  if (displayName) {
    await query("UPDATE app_users SET display_name = ?, package_name = ?, status = ? WHERE id = ? AND role = 'user'", [
      displayName,
      packageName,
      status,
      userId,
    ]);
  } else {
    await query("UPDATE app_users SET package_name = ?, status = ? WHERE id = ? AND role = 'user'", [
      packageName,
      status,
      userId,
    ]);
  }

  if (password) {
    await query("UPDATE app_users SET password_hash = ? WHERE id = ? AND role = 'user'", [hashSecret(password), userId]);
  }

  if (licenseKey) {
    await query(
      "UPDATE license_keys SET license_hash = ?, license_key_display = ?, package_name = ?, status = ? WHERE user_id = ?",
      [hashSecret(licenseKey), licenseKey, packageName, status, userId],
    );
  } else {
    await query("UPDATE license_keys SET package_name = ?, status = ? WHERE user_id = ?", [packageName, status, userId]);
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  await ensureAdminSchema();

  const { id } = await context.params;
  const userId = Number(id);
  await query("DELETE FROM license_keys WHERE user_id = ?", [userId]);
  await query("DELETE FROM app_users WHERE id = ? AND role = 'user'", [userId]);
  return NextResponse.json({ ok: true });
}
