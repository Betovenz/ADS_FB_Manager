import { NextResponse } from "next/server";
import { getUserSession } from "@/server/auth/session";

export async function GET() {
  const session = await getUserSession();
  if (!session) return NextResponse.json({ ok: false, session: null }, { status: 401 });
  return NextResponse.json({ ok: true, session });
}
