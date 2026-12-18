import mysql from "mysql2/promise";

const globalForDb = globalThis as typeof globalThis & {
  __adsFbAdminPool?: mysql.Pool;
};

export function getPool() {
  if (!globalForDb.__adsFbAdminPool) {
    globalForDb.__adsFbAdminPool = mysql.createPool({
      host: process.env.DB_HOST || "127.0.0.1",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD ?? "",
      database: process.env.DB_NAME || "ads_fb_manager",
      waitForConnections: true,
      connectionLimit: 10,
      timezone: "+07:00",
    });
  }
  return globalForDb.__adsFbAdminPool;
}

export async function query<T>(sql: string, params: unknown[] = []): Promise<T> {
  const [rows] = await getPool().query(sql, params);
  return rows as T;
}
