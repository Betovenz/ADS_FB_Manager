"use client";

import { useEffect, useState } from "react";
import { LoginScreen, type UserSession } from "@/modules/auth/LoginScreen";
import { BotWorkspace } from "@/modules/layout/BotWorkspace";

export default function HomePage() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ok) setSession(data.session);
      })
      .finally(() => setChecking(false));
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setSession(null);
  }

  if (checking) return <main className="grid min-h-screen place-items-center bg-slate-100 text-sm text-slate-500">กำลังตรวจสอบการเข้าสู่ระบบ...</main>;
  if (!session) return <LoginScreen onLoggedIn={setSession} />;
  return <BotWorkspace session={session} onLogout={logout} />;
}
