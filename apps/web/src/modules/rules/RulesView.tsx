"use client";

import { useState } from "react";
import type { FbAccount, FbCampaign, FbRule } from "@/modules/shared/types";

export function RulesView({
  accounts,
  campaigns,
  rules,
  onReload,
}: {
  accounts: FbAccount[];
  campaigns: FbCampaign[];
  rules: FbRule[];
  onReload: () => Promise<void>;
}) {
  const [fbAccountId, setFbAccountId] = useState<string>(accounts[0]?.id ? String(accounts[0].id) : "");
  const [name, setName] = useState("");
  const [ruleType, setRuleType] = useState<"stop_loss" | "scale_budget">("stop_loss");
  const [targetCampaignId, setTargetCampaignId] = useState("");
  const [minSpend, setMinSpend] = useState("500");
  const [maxResults, setMaxResults] = useState("0");
  const [maxCpa, setMaxCpa] = useState("150");
  const [minResults, setMinResults] = useState("2");
  const [minRoas, setMinRoas] = useState("2.0");
  const [scalePercent, setScalePercent] = useState("20");
  const [maxDailyBudget, setMaxDailyBudget] = useState("5000");
  const [cooldownMinutes, setCooldownMinutes] = useState("30");
  const [dryRun, setDryRun] = useState(true);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("");

  async function createRule(event: React.FormEvent) {
    event.preventDefault();
    const targetAcc = Number(fbAccountId || accounts[0]?.id || 0);
    if (!targetAcc) {
      setMessage("กรุณาเชื่อมต่อบัญชี Meta Ads ก่อน");
      return;
    }
    setMessage("");

    const condition =
      ruleType === "stop_loss"
        ? { min_spend: Number(minSpend), max_results: Number(maxResults), max_cpa: Number(maxCpa) }
        : { min_results: Number(minResults), min_roas: Number(minRoas), max_cpa: Number(maxCpa) };

    const action =
      ruleType === "scale_budget"
        ? { scale_percent: Number(scalePercent), max_daily_budget: Number(maxDailyBudget) }
        : { status: "PAUSED" };

    const res = await fetch("/api/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fb_account_id: targetAcc,
        name,
        rule_type: ruleType,
        target_campaign_id: targetCampaignId || null,
        condition,
        action,
        cooldown_minutes: Number(cooldownMinutes),
        dry_run: dryRun,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "สร้างกฎไม่สำเร็จ");
      return;
    }
    setName("");
    setMessage("บันทึกกฎบอทเรียบร้อยแล้ว");
    await onReload();
  }

  async function runBotNow() {
    setRunning(true);
    setMessage("");
    const res = await fetch("/api/rules/run", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setRunning(false);
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "รันบอทไม่สำเร็จ");
      return;
    }
    const s = data.stats;
    setMessage(`ตรวจสอบแล้ว ${s.checked} แคมเปญ | เข้าเงื่อนไข ${s.triggered} รายการ | ข้าม Cooldown ${s.skippedCooldown}`);
    await onReload();
  }

  async function toggleField(rule: FbRule, field: "enabled" | "dry_run") {
    const nextValue = field === "enabled" ? !rule.enabled : !rule.dry_run;
    await fetch(`/api/rules/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: nextValue }),
    });
    await onReload();
  }

  async function deleteRule(id: number) {
    await fetch(`/api/rules/${id}`, { method: "DELETE" });
    await onReload();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-sm font-black text-slate-800">สั่งประมวลผลกฎบอททันที</h2>
          <p className="text-xs text-slate-500">ตรวจสอบแคมเปญจาก Snapshot ล่าสุดตามกฎที่เปิดใช้งาน</p>
        </div>
        <button
          onClick={runBotNow}
          disabled={running || rules.length === 0}
          className="h-10 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {running ? "กำลังประมวลผล..." : "รันบอทตรวจสอบทันที"}
        </button>
      </div>

      <form onSubmit={createRule} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <h3 className="text-base font-black">สร้างกฎบอทใหม่</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs font-bold text-slate-600">
            ชื่อกฎ
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น ตัดขาดทุนเกิน 500 ไม่มีทัก" className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal" />
          </label>
          <label className="text-xs font-bold text-slate-600">
            ประเภทกฎ
            <select value={ruleType} onChange={(e) => setRuleType(e.target.value as "stop_loss" | "scale_budget")} className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal">
              <option value="stop_loss">Stop Loss (สั่งหยุดแคมเปญ)</option>
              <option value="scale_budget">Scale Budget (เพิ่มงบอัตโนมัติ)</option>
            </select>
          </label>
          <label className="text-xs font-bold text-slate-600">
            บัญชี Meta Ads
            <select value={fbAccountId || (accounts[0]?.id ? String(accounts[0].id) : "")} onChange={(e) => setFbAccountId(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal">
              {accounts.map((acc) => <option key={acc.id} value={acc.id}>{acc.account_name}</option>)}
            </select>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <label className="text-xs font-bold text-slate-600">
            เป้าหมายแคมเปญ
            <select value={targetCampaignId} onChange={(e) => setTargetCampaignId(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal">
              <option value="">ทุกแคมเปญที่ ACTIVE</option>
              {campaigns.map((c) => <option key={c.campaign_id} value={c.campaign_id}>{c.campaign_name}</option>)}
            </select>
          </label>

          {ruleType === "stop_loss" ? (
            <>
              <label className="text-xs font-bold text-slate-600">ใช้จ่ายขั้นต่ำ (บาท)<input type="number" value={minSpend} onChange={(e) => setMinSpend(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal" /></label>
              <label className="text-xs font-bold text-slate-600">ถ้าผลลัพธ์ &lt;= (ครั้ง)<input type="number" value={maxResults} onChange={(e) => setMaxResults(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal" /></label>
              <label className="text-xs font-bold text-slate-600">หรือ CPA &gt; (บาท)<input type="number" value={maxCpa} onChange={(e) => setMaxCpa(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal" /></label>
            </>
          ) : (
            <>
              <label className="text-xs font-bold text-slate-600">ผลลัพธ์ขั้นต่ำ (ครั้ง)<input type="number" value={minResults} onChange={(e) => setMinResults(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal" /></label>
              <label className="text-xs font-bold text-slate-600">ROAS ขั้นต่ำ<input type="number" step="0.1" value={minRoas} onChange={(e) => setMinRoas(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal" /></label>
              <label className="text-xs font-bold text-slate-600">เพิ่มงบ (%)<input type="number" value={scalePercent} onChange={(e) => setScalePercent(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal" /></label>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            {ruleType === "scale_budget" && (
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
                งบสูงสุด/วัน
                <input type="number" value={maxDailyBudget} onChange={(e) => setMaxDailyBudget(e.target.value)} className="h-9 w-28 rounded-lg border border-slate-300 px-2.5 text-sm font-normal" />
              </label>
            )}
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
              Cooldown (นาที)
              <input type="number" value={cooldownMinutes} onChange={(e) => setCooldownMinutes(e.target.value)} className="h-9 w-20 rounded-lg border border-slate-300 px-2.5 text-sm font-normal" />
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={dryRun} onChange={(e) => setDryRun(e.target.checked)} className="h-4 w-4 accent-blue-600" />
              โหมด Dry-Run (จำลองก่อน ไม่ยิงจริง)
            </label>
          </div>
          <button className="h-10 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700">+ บันทึกกฎ</button>
        </div>
        {message && <p className="text-xs font-bold text-blue-700">{message}</p>}
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">ชื่อกฎ</th>
              <th>ประเภท</th>
              <th>โหมด</th>
              <th>สถานะ</th>
              <th>จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-bold">{rule.name}</td>
                <td>{rule.rule_type === "stop_loss" ? "Stop Loss" : "Scale Budget"}</td>
                <td>
                  <button onClick={() => toggleField(rule, "dry_run")} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${rule.dry_run ? "bg-indigo-100 text-indigo-700" : "bg-rose-100 text-rose-700"}`}>
                    {rule.dry_run ? "Dry-Run" : "Live (ยิงจริง)"}
                  </button>
                </td>
                <td>
                  <button onClick={() => toggleField(rule, "enabled")} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${rule.enabled ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                    {rule.enabled ? "เปิดใช้งาน" : "ปิดอยู่"}
                  </button>
                </td>
                <td>
                  <button onClick={() => deleteRule(rule.id)} className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white hover:bg-red-700">ลบ</button>
                </td>
              </tr>
            ))}
            {rules.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-xs text-slate-400">ยังไม่มีกฎบอทที่ตั้งไว้</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
