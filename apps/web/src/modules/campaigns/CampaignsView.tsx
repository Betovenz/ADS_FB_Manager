"use client";

import { useState } from "react";
import type { FbAccount, FbCampaign } from "@/modules/shared/types";

export function CampaignsView({
  accounts,
  campaigns,
  onReload,
}: {
  accounts: FbAccount[];
  campaigns: FbCampaign[];
  onReload: () => Promise<void>;
}) {
  const [selectedAccountId, setSelectedAccountId] = useState<string>(accounts[0]?.id ? String(accounts[0].id) : "");
  const [syncing, setSyncing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newObjective, setNewObjective] = useState("OUTCOME_SALES");
  const [newBudget, setNewBudget] = useState("300");
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState("");

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    const targetId = Number(selectedAccountId || accounts[0]?.id || 0);
    if (!targetId) return setMessage("กรุณาเชื่อมต่อบัญชี Meta Ads ก่อน");
    setCreating(true);
    setMessage("");
    const res = await fetch("/api/meta/campaigns/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fb_account_id: targetId,
        name: newName,
        objective: newObjective,
        daily_budget: Number(newBudget),
        status: "PAUSED",
      }),
    });
    const data = await res.json().catch(() => ({}));
    setCreating(false);
    if (!res.ok || !data.ok) return setMessage(data.error ?? "สร้างแคมเปญไม่สำเร็จ");
    setNewName("");
    setShowCreate(false);
    setMessage(`สร้างแคมเปญ (${data.campaign_id}) สำเร็จ`);
    await onReload();
  }

  async function handleSync() {
    const targetId = Number(selectedAccountId || accounts[0]?.id || 0);
    if (!targetId) {
      setMessage("กรุณาเชื่อมต่อบัญชี Meta Ads ก่อน");
      return;
    }
    setSyncing(true);
    setMessage("");
    const res = await fetch("/api/meta/campaigns/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fb_account_id: targetId }),
    });
    const data = await res.json().catch(() => ({}));
    setSyncing(false);
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "ซิงค์แคมเปญไม่สำเร็จ");
      return;
    }
    setMessage(`ซิงค์แคมเปญสำเร็จ ${data.synced} รายการ`);
    await onReload();
  }

  async function toggleStatus(camp: FbCampaign) {
    const nextStatus = camp.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    setBusyId(camp.campaign_id);
    setMessage("");
    const res = await fetch(`/api/meta/campaigns/${encodeURIComponent(camp.campaign_id)}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "เปลี่ยนสถานะไม่สำเร็จ");
      return;
    }
    await onReload();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedAccountId || (accounts[0]?.id ? String(accounts[0].id) : "")}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
          >
            {accounts.length === 0 && <option value="">ยังไม่มีบัญชี Meta Ads</option>}
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.account_name} ({acc.ad_account_id})
              </option>
            ))}
          </select>
          <button
            onClick={handleSync}
            disabled={syncing || accounts.length === 0}
            className="h-10 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {syncing ? "กำลังซิงค์..." : "ซิงค์แคมเปญจาก Meta"}
          </button>
          <button
            onClick={() => setShowCreate((prev) => !prev)}
            disabled={accounts.length === 0}
            className="h-10 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            + สร้างแคมเปญใหม่
          </button>
        </div>
        {message && <span className="text-xs font-bold text-blue-700">{message}</span>}
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm grid gap-3 sm:grid-cols-4 items-end">
          <label className="text-xs font-bold text-slate-600">
            ชื่อแคมเปญ
            <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="เช่น FB Sales Campaign" className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal" />
          </label>
          <label className="text-xs font-bold text-slate-600">
            วัตถุประสงค์
            <select value={newObjective} onChange={(e) => setNewObjective(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal">
              <option value="OUTCOME_SALES">ยอดขาย (OUTCOME_SALES)</option>
              <option value="OUTCOME_ENGAGEMENT">การมีส่วนร่วม / ทักแชท (OUTCOME_ENGAGEMENT)</option>
              <option value="OUTCOME_TRAFFIC">เข้าชมเว็บไซต์ (OUTCOME_TRAFFIC)</option>
            </select>
          </label>
          <label className="text-xs font-bold text-slate-600">
            งบต่อวัน (บาท)
            <input required type="number" min={40} value={newBudget} onChange={(e) => setNewBudget(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal" />
          </label>
          <button disabled={creating} className="h-10 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
            {creating ? "กำลังสร้าง..." : "ยืนยันสร้าง (PAUSED)"}
          </button>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">แคมเปญ</th>
              <th>สถานะ</th>
              <th>งบ/วัน</th>
              <th>ใช้จ่ายวันนี้</th>
              <th>ผลลัพธ์</th>
              <th>CPA</th>
              <th>ROAS</th>
              <th>จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((camp) => (
              <tr key={camp.campaign_id} className="border-t border-slate-100">
                <td className="px-4 py-3">
                  <p className="font-bold text-slate-900">{camp.campaign_name}</p>
                  <p className="text-xs text-slate-400">{camp.campaign_id}</p>
                </td>
                <td>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${camp.status === "ACTIVE" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                    {camp.status}
                  </span>
                </td>
                <td>{Number(camp.daily_budget).toLocaleString("th-TH")}</td>
                <td>{Number(camp.spend).toLocaleString("th-TH")}</td>
                <td>{camp.results}</td>
                <td>{Number(camp.cpa).toLocaleString("th-TH")}</td>
                <td>{Number(camp.roas).toFixed(2)}x</td>
                <td>
                  <button
                    disabled={busyId === camp.campaign_id}
                    onClick={() => toggleStatus(camp)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold text-white ${camp.status === "ACTIVE" ? "bg-amber-600 hover:bg-amber-700" : "bg-emerald-600 hover:bg-emerald-700"}`}
                  >
                    {camp.status === "ACTIVE" ? "หยุดชั่วคราว" : "เปิดทำงาน"}
                  </button>
                </td>
              </tr>
            ))}
            {campaigns.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-400">
                  ยังไม่มีข้อมูลแคมเปญ กดปุ่ม &quot;ซิงค์แคมเปญจาก Meta&quot; ด้านบนเพื่อดึงข้อมูล
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
