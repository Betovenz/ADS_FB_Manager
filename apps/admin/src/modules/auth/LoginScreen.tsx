"use client";

import { useState } from "react";

export type AdminSession = {
  id: number;
  username: string;
  display_name: string;
  role: "admin";
};

export function LoginScreen({ onLoggedIn }: { onLoggedIn: (session: AdminSession) => void }) {
  const [licenseKey, setLicenseKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ license_key: licenseKey }),
    });
    const data = await response.json().catch(() => ({}));
    setLoading(false);
    if (!response.ok || !data.ok) {
      setError(data.error ?? "เข้าสู่ระบบหลังบ้านไม่สำเร็จ");
      return;
    }
    onLoggedIn(data.session);
  }

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-b from-slate-100 to-slate-200 p-6 text-slate-900">
      <div className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.14)]">
        <div className="flex items-center justify-between bg-[#0b172a] px-7 py-6 text-white">
          <div className="flex items-center gap-3.5">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 text-sm font-black text-white shadow">ADS</div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-blue-300">ADS FB Project</p>
              <h1 className="text-xl font-black">หลังบ้านแอดมิน</h1>
            </div>
          </div>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-slate-200">Admin</span>
        </div>
        <form className="space-y-5 p-7" onSubmit={submit}>
          <label className="block text-xs font-bold text-slate-700">
            License Key หลังบ้าน
            <div className="relative mt-2">
              <input
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 pr-16 text-sm font-normal text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                type={showKey ? "text" : "password"}
                value={licenseKey}
                onChange={(event) => setLicenseKey(event.target.value)}
                placeholder="กรอก License Key"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                {showKey ? "ซ่อน" : "แสดง"}
              </button>
            </div>
          </label>
          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-bold text-red-700">{error}</div>}
          <button
            className="h-11 w-full rounded-xl bg-blue-600 text-sm font-black text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
            disabled={loading}
          >
            {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบหลังบ้าน"}
          </button>
        </form>
      </div>
    </main>
  );
}
