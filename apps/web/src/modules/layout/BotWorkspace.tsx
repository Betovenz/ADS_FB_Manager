"use client";

import { useEffect, useState } from "react";
import type { UserSession } from "@/modules/auth/LoginScreen";
import type { FbAccount, FbCampaign, FbLog, FbRule } from "@/modules/shared/types";
import { CampaignsView } from "@/modules/campaigns/CampaignsView";
import { RulesView } from "@/modules/rules/RulesView";
import { LogsView } from "@/modules/logs/LogsView";

type PageKey = "dashboard" | "accounts" | "campaigns" | "rules" | "logs";

const NAV_ITEMS: Array<{ key: PageKey; label: string }> = [
  { key: "dashboard", label: "ภาพรวม" },
  { key: "accounts", label: "บัญชี Meta Ads" },
  { key: "campaigns", label: "แคมเปญ" },
  { key: "rules", label: "กฎบอทอัตโนมัติ" },
  { key: "logs", label: "ประวัติการทำงาน" },
];

export function BotWorkspace({ session, onLogout }: { session: UserSession; onLogout: () => void }) {
  const [page, setPage] = useState<PageKey>("dashboard");
  const [accounts, setAccounts] = useState<FbAccount[]>([]);
  const [campaigns, setCampaigns] = useState<FbCampaign[]>([]);
  const [rules, setRules] = useState<FbRule[]>([]);
  const [logs, setLogs] = useState<FbLog[]>([]);
  const [notifications, setNotifications] = useState<Array<{ id: number; title: string; body: string; severity: string }>>([]);
  const [tokenInput, setTokenInput] = useState("");
  const [accountName, setAccountName] = useState("");
  const [notice, setNotice] = useState("");

  async function reloadAll() {
    const [accRes, campRes, ruleRes, logRes, notifRes] = await Promise.all([
      fetch("/api/meta/accounts"),
      fetch("/api/meta/campaigns"),
      fetch("/api/rules"),
      fetch("/api/logs"),
      fetch("/api/notifications"),
    ]);
    const [accData, campData, ruleData, logData, notifData] = await Promise.all([
      accRes.json().catch(() => ({})),
      campRes.json().catch(() => ({})),
      ruleRes.json().catch(() => ({})),
      logRes.json().catch(() => ({})),
      notifRes.json().catch(() => ({})),
    ]);
    if (accData.ok) setAccounts(accData.accounts ?? []);
    if (campData.ok) setCampaigns(campData.campaigns ?? []);
    if (ruleData.ok) setRules(ruleData.rules ?? []);
    if (logData.ok) setLogs(logData.logs ?? []);
    if (notifData.ok) setNotifications(notifData.notifications ?? []);
  }

  useEffect(() => {
    void reloadAll();
  }, []);

  async function connectAccount(event: React.FormEvent) {
    event.preventDefault();
    setNotice("");
    const res = await fetch("/api/meta/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ account_name: accountName, access_token: tokenInput }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      setNotice(data.error ?? "เชื่อมต่อบัญชีไม่สำเร็จ");
      return;
    }
    setAccountName("");
    setTokenInput("");
    setNotice("เชื่อมต่อบัญชี Meta Ads สำเร็จ");
    await reloadAll();
  }

  const totalSpend = campaigns.reduce((sum, c) => sum + Number(c.spend ?? 0), 0);
  const totalResults = campaigns.reduce((sum, c) => sum + Number(c.results ?? 0), 0);
  const activeRulesCount = rules.filter((r) => r.enabled).length;

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900">
      <aside className="w-60 shrink-0 bg-[#0b172a] text-white flex flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-3 pb-5 border-b border-white/10">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-xs font-black">ADS</div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-blue-300">ADS FB Project</p>
              <p className="text-xs text-slate-300">{session.package_name ?? "Standard"}</p>
            </div>
          </div>
          <nav className="mt-5 space-y-1.5">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                onClick={() => setPage(item.key)}
                className={`w-full text-left rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                  page === item.key ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-white/10"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
        <div className="border-t border-white/10 pt-4 space-y-2">
          <p className="text-xs text-slate-300 truncate">{session.display_name}</p>
          <button onClick={onLogout} className="w-full rounded-lg bg-white/10 py-2 text-xs font-bold hover:bg-white/20">ออกจากระบบ</button>
        </div>
      </aside>

      <main className="flex-1 p-6 space-y-6 overflow-x-hidden">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-black">{NAV_ITEMS.find((n) => n.key === page)?.label}</h1>
          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">Meta Graph API v21.0</span>
        </header>

        {page === "dashboard" && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold text-slate-500">บัญชี Meta Ads</p>
                <p className="mt-2 text-3xl font-black">{accounts.length}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold text-slate-500">ใช้จ่ายวันนี้ (รวม)</p>
                <p className="mt-2 text-3xl font-black">{totalSpend.toLocaleString("th-TH")}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold text-slate-500">ผลลัพธ์วันนี้ (รวม)</p>
                <p className="mt-2 text-3xl font-black text-emerald-600">{totalResults}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold text-slate-500">กฎบอทที่เปิดใช้งาน (Auto 5 นาที)</p>
                <p className="mt-2 text-3xl font-black text-blue-600">{activeRulesCount}</p>
              </div>
            </div>
            {notifications.length > 0 && (
              <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 space-y-2">
                <p className="text-xs font-black uppercase tracking-wider text-blue-700">ประกาศจากแอดมิน</p>
                {notifications.map((n) => (
                  <div key={n.id} className="rounded-xl bg-white p-3 border border-blue-100">
                    <p className="text-sm font-bold text-slate-900">{n.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {page === "accounts" && (
          <div className="space-y-5">
            <form onSubmit={connectAccount} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h2 className="text-base font-black">เชื่อมต่อบัญชี Meta Ads ด้วย Access Token</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="ชื่อเรียกบัญชี (ไม่บังคับ)" className="h-10 rounded-xl border border-slate-300 px-3 text-sm" />
                <input required type="password" value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Meta System User Access Token" className="h-10 rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              {notice && <p className="text-xs font-bold text-blue-700">{notice}</p>}
              <button className="h-10 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700">ตรวจสอบและเชื่อมต่อ</button>
            </form>
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr><th className="px-4 py-3">ชื่อบัญชี</th><th>Ad Account ID</th><th>สกุลเงิน</th><th>สถานะ</th></tr>
                </thead>
                <tbody>
                  {accounts.map((acc) => (
                    <tr key={acc.id} className="border-t border-slate-100">
                      <td className="px-4 py-3 font-bold">{acc.account_name}</td>
                      <td><code>{acc.ad_account_id}</code></td>
                      <td>{acc.currency ?? "THB"}</td>
                      <td><span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">{acc.account_status}</span></td>
                    </tr>
                  ))}
                  {accounts.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-6 text-center text-xs text-slate-400">ยังไม่มีบัญชี Meta Ads ที่เชื่อมต่อ</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {page === "campaigns" && <CampaignsView accounts={accounts} campaigns={campaigns} onReload={reloadAll} />}
        {page === "rules" && <RulesView accounts={accounts} campaigns={campaigns} rules={rules} onReload={reloadAll} />}
        {page === "logs" && <LogsView logs={logs} onReload={reloadAll} />}
      </main>
    </div>
  );
}
