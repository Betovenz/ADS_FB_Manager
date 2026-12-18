"use client";

import type { FbLog } from "@/modules/shared/types";

export function LogsView({ logs, onReload }: { logs: FbLog[]; onReload: () => Promise<void> }) {
  const badgeStyle = (level: string) => {
    if (level === "success") return "bg-emerald-100 text-emerald-700";
    if (level === "warning") return "bg-amber-100 text-amber-700";
    if (level === "error") return "bg-red-100 text-red-700";
    return "bg-blue-100 text-blue-700";
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={onReload} className="h-9 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50">
          รีเฟรช Log
        </button>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">เวลา</th>
              <th>ระดับ</th>
              <th>Action</th>
              <th>รายละเอียด</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-t border-slate-100">
                <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{new Date(log.created_at).toLocaleString("th-TH")}</td>
                <td><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${badgeStyle(log.level)}`}>{log.level}</span></td>
                <td className="font-mono text-xs text-slate-600">{log.action}</td>
                <td className="text-slate-800">{log.message}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-xs text-slate-400">ยังไม่มีประวัติการทำงาน</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
