import crypto from "node:crypto";
import { cookies } from "next/headers";

export const WEB_SESSION_COOKIE = "ads_fb_session";

export type UserSession = {
  id: number;
  username: string;
  display_name: string;
  role: string;
  package_name: string | null;
  exp: number;
};

function secretKey() {
  return process.env.SESSION_SECRET || "ads-fb-session-secret-change-me";
}

export function hashSecret(value: string) {
  return crypto.createHash("sha256").update(value.trim()).digest("hex");
}

export function signSession(payload: Omit<UserSession, "exp">) {
  const data: UserSession = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(data)).toString("base64url");
  const sig = crypto.createHmac("sha256", secretKey()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySession(token: string | undefined): UserSession | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", secretKey()).update(encoded).digest("base64url");
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as UserSession;
    if (!parsed || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getUserSession() {
  const store = await cookies();
  return verifySession(store.get(WEB_SESSION_COOKIE)?.value);
}
