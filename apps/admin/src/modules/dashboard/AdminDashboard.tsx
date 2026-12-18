"use client";

import { useEffect, useState } from "react";
import type { AdminSession } from "@/modules/auth/LoginScreen";

type UserRow = {
  id: number;
  username: string;
  display_name: string;
  role: string;
  package_name: string | null;
  status: string;
  license_key_display?: string | null;
};

type PackageRow = {
  id: number;
  code: string;
  name: string;
  price_thb: string | number;
  duration_days: number;
  max_accounts: number;
  max_campaigns: number;
};

type NotificationRow = {
  id: number;
  title: string;
  body: string;
  severity: string;
  created_at: string;
};

export function AdminDashboard({ session, onLogout }: { session: AdminSession; onLogout: () => void }) {
  const [tab, setTab] = useState<"users" | "packages" | "notifications">("users");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [form, setForm] = useState({ username: "", password: "", display_name: "", package_name: "standard", license_key: "" });
  const [editing, setEditing] = useState<(UserRow & { password: string; license_key: string }) | null>(null);
  const [notifForm, setNotifForm] = useState({ title: "", body: "", severity: "info" });
  const [message, setMessage] = useState("");

  async function reload() {
    const [uRes, pRes, nRes] = await Promise.all([
      fetch("/api/admin/users"),
      fetch("/api/packages"),
      fetch("/api/notifications"),
    ]);
    const [uData, pData, nData] = await Promise.all([
      uRes.json().catch(() => ({})),
      pRes.json().catch(() => ({})),
      nRes.json().catch(() => ({})),
    ]);
    if (uData.ok) setUsers(uData.users ?? []);
    if (pData.ok) setPackages(pData.packages ?? []);
    if (nData.ok) setNotifications(nData.notifications ?? []);
  }

  useEffect(() => {
    void reload();
  }, []);

  async function createUser(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "สร้างผู้ใช้ไม่สำเร็จ");
      return;
    }
    setForm({ username: "", password: "", display_name: "", package_name: "standard", license_key: "" });
    setMessage("สร้างผู้ใช้และ License Key เรียบร้อยแล้ว");
    await reload();
  }

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    await fetch(`/api/admin/users/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        display_name: editing.display_name,
        package_name: editing.package_name,
        status: editing.status,
        password: editing.password,
        license_key: editing.license_key,
      }),
    });
    setEditing(null);
    setMessage("อัปเดตข้อมูลผู้ใช้เรียบร้อยแล้ว");
    await reload();
  }

  async function deleteUser(user: UserRow) {
    if (!window.confirm(`ต้องการลบผู้ใช้ "${user.username}" ใช่หรือไม่?`)) return;
    await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
    setMessage(`ลบผู้ใช้ "${user.username}" แล้ว`);
    await reload();
  }

  async function createNotification(event: React.FormEvent) {
    event.preventDefault();
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(notifForm),
    });
    setNotifForm({ title: "", body: "", severity: "info" });
    await reload();
  }

  async function deleteNotification(id: number) {
    await fetch(`/api/notifications?id=${id}`, { method: "DELETE" });
    await reload();
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-[#0b172a] px-6 py-4 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-xs font-black">ADS</div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-blue-300">ADS FB Admin</p>
            <h1 className="text-lg font-black">ระบบหลังบ้านจัดการสมาชิก</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-300">{session.display_name}</span>
          <button onClick={onLogout} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20">ออกจากระบบ</button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-6 space-y-6">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setTab("users")} className={`rounded-lg px-4 py-2 text-sm font-bold ${tab === "users" ? "bg-blue-600 text-white" : "bg-white text-slate-700 border border-slate-200"}`}>ผู้ใช้งาน &amp; License</button>
          <button onClick={() => setTab("packages")} className={`rounded-lg px-4 py-2 text-sm font-bold ${tab === "packages" ? "bg-blue-600 text-white" : "bg-white text-slate-700 border border-slate-200"}`}>แพ็กเกจ</button>
          <button onClick={() => setTab("notifications")} className={`rounded-lg px-4 py-2 text-sm font-bold ${tab === "notifications" ? "bg-blue-600 text-white" : "bg-white text-slate-700 border border-slate-200"}`}>ประกาศแจ้งเตือน</button>
        </div>

        {tab === "users" && (
          <div className="space-y-6">
            <form onSubmit={createUser} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm grid gap-3 sm:grid-cols-5 items-end">
              <label className="text-xs font-bold text-slate-600">Username<input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal" /></label>
              <label className="text-xs font-bold text-slate-600">Password<input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal" /></label>
              <label className="text-xs font-bold text-slate-600">ชื่อแสดง<input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal" /></label>
              <label className="text-xs font-bold text-slate-600">แพ็กเกจ
                <select value={form.package_name} onChange={(e) => setForm({ ...form, package_name: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal bg-white">
                  {packages.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
                </select>
              </label>
              <button className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700">+ เพิ่มผู้ใช้</button>
              {message && <p className="sm:col-span-5 text-xs font-bold text-blue-700">{message}</p>}
            </form>

            <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Username</th>
                    <th>ชื่อ</th>
                    <th>Role</th>
                    <th>แพ็กเกจ</th>
                    <th>License Key</th>
                    <th>สถานะ</th>
                    <th>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-t border-slate-100">
                      <td className="px-4 py-3 font-bold">{u.username}</td>
                      <td>{u.display_name}</td>
                      <td>{u.role}</td>
                      <td>{u.package_name ?? "-"}</td>
                      <td><code className="rounded bg-slate-100 px-2 py-0.5 text-xs">{u.license_key_display || "-"}</code></td>
                      <td><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${u.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{u.status}</span></td>
                      <td>
                        {u.role === "user" ? (
                          <div className="flex gap-2">
                            <button onClick={() => setEditing({ ...u, password: "", license_key: u.license_key_display ?? "" })} className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white hover:bg-blue-700">แก้ไข</button>
                            <button onClick={() => deleteUser(u)} className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white hover:bg-red-700">ลบ</button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">บัญชีระบบ</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}

        {tab === "packages" && (
          <section className="grid gap-4 sm:grid-cols-3">
            {packages.map((pkg) => (
              <div key={pkg.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase text-blue-600">{pkg.code}</p>
                <h2 className="mt-1 text-xl font-black">{pkg.name}</h2>
                <p className="mt-2 text-2xl font-black text-slate-900">{Number(pkg.price_thb).toLocaleString("th-TH")} บาท</p>
                <p className="mt-2 text-xs text-slate-500">สูงสุด {pkg.max_accounts} บัญชีโฆษณา / {pkg.max_campaigns} แคมเปญ ({pkg.duration_days} วัน)</p>
              </div>
            ))}
          </section>
        )}

        {tab === "notifications" && (
          <div className="space-y-5">
            <form onSubmit={createNotification} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h2 className="text-base font-black">ส่งประกาศแจ้งเตือนผู้ใช้</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <input required value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} placeholder="หัวข้อประกาศ" className="h-10 rounded-lg border border-slate-300 px-3 text-sm sm:col-span-2" />
                <select value={notifForm.severity} onChange={(e) => setNotifForm({ ...notifForm, severity: e.target.value })} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm">
                  <option value="info">ทั่วไป (Info)</option>
                  <option value="warning">แจ้งเตือน (Warning)</option>
                </select>
              </div>
              <textarea required value={notifForm.body} onChange={(e) => setNotifForm({ ...notifForm, body: e.target.value })} placeholder="รายละเอียดประกาศ..." rows={3} className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
              <button className="h-10 rounded-lg bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700">เผยแพร่ประกาศ</button>
            </form>
            <div className="space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div>
                    <p className="font-bold text-slate-900">{n.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{n.body}</p>
                  </div>
                  <button onClick={() => deleteNotification(n.id)} className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white">ลบ</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
          <form onSubmit={saveEdit} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-black">แก้ไขผู้ใช้: {editing.username}</h2>
            <label className="block text-xs font-bold text-slate-600">ชื่อแสดง<input value={editing.display_name} onChange={(e) => setEditing({ ...editing, display_name: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal" /></label>
            <label className="block text-xs font-bold text-slate-600">รหัสผ่านใหม่ (เว้นว่างถ้าไม่เปลี่ยน)<input type="password" value={editing.password} onChange={(e) => setEditing({ ...editing, password: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal" /></label>
            <label className="block text-xs font-bold text-slate-600">License Key<input value={editing.license_key} onChange={(e) => setEditing({ ...editing, license_key: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal" /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-bold text-slate-600">แพ็กเกจ
                <select value={editing.package_name ?? "standard"} onChange={(e) => setEditing({ ...editing, package_name: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal">
                  {packages.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
                </select>
              </label>
              <label className="block text-xs font-bold text-slate-600">สถานะ
                <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal">
                  <option value="active">active</option>
                  <option value="suspended">suspended</option>
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-bold">ยกเลิก</button>
              <button className="h-10 rounded-lg bg-blue-600 px-5 text-sm font-bold text-white">บันทึก</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
