"use client";

import { useEffect, useState } from "react";
import { LoginScreen, type AdminSession } from "@/modules/auth/LoginScreen";
import { AdminDashboard } from "@/modules/dashboard/AdminDashboard";

export default function AdminPage() {
  const [session, setSession] = useState<AdminSession | null>(null);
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

  if (checking) return <main className="grid min-h-screen place-items-center bg-slate-100 text-sm text-slate-500">กำลังตรวจสอบสิทธิ์...</main>;
  if (!session) return <LoginScreen onLoggedIn={setSession} />;
  return <AdminDashboard session={session} onLogout={logout} />;
}
