import { NextResponse } from "next/server";
import { WEB_SESSION_COOKIE } from "@/server/auth/session";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(WEB_SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
