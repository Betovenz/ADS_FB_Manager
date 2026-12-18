import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "ads_fb_admin_session";

export type AdminSession = {
  id: number;
  username: string;
  display_name: string;
  role: "admin";
  exp: number;
};

function secretKey() {
  return process.env.SESSION_SECRET || "ads-fb-session-secret-change-me";
}

export function hashSecret(value: string) {
  return crypto.createHash("sha256").update(value.trim()).digest("hex");
}

export function signSession(payload: Omit<AdminSession, "exp">) {
  const data: AdminSession = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(data)).toString("base64url");
  const sig = crypto.createHmac("sha256", secretKey()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySession(token: string | undefined): AdminSession | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", secretKey()).update(encoded).digest("base64url");
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as AdminSession;
    if (!parsed || parsed.exp < Date.now() || parsed.role !== "admin") return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession() {
  const store = await cookies();
  return verifySession(store.get(ADMIN_SESSION_COOKIE)?.value);
}
