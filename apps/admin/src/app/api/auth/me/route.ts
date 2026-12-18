import { NextResponse } from "next/server";
import { getAdminSession } from "@/server/auth/session";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ ok: false, session: null }, { status: 401 });
  return NextResponse.json({ ok: true, session });
}
