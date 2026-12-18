import { query } from "@/server/db/pool";
import { hashSecret } from "@/server/auth/session";

let initialized = false;

export async function ensureAdminSchema() {
  if (initialized) return;

  await query(`CREATE TABLE IF NOT EXISTS app_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(120) NOT NULL UNIQUE,
    display_name VARCHAR(160) NOT NULL,
    password_hash VARCHAR(255) NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'user',
    package_name VARCHAR(64) NULL,
    starts_at DATE NULL,
    expires_at DATE NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await query(`CREATE TABLE IF NOT EXISTS packages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    price_thb DECIMAL(10,2) NOT NULL DEFAULT 0,
    duration_days INT NOT NULL DEFAULT 30,
    max_accounts INT NOT NULL DEFAULT 1,
    max_campaigns INT NOT NULL DEFAULT 10,
    details TEXT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await query(`CREATE TABLE IF NOT EXISTS license_keys (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    label VARCHAR(120) NOT NULL,
    license_hash VARCHAR(255) NOT NULL,
    license_key_display VARCHAR(255) NULL,
    package_name VARCHAR(64) NULL,
    starts_at DATE NULL,
    expires_at DATE NULL,
    max_accounts INT NOT NULL DEFAULT 1,
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await query(`CREATE TABLE IF NOT EXISTS app_notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    severity VARCHAR(32) NOT NULL DEFAULT 'info',
    target_role VARCHAR(32) NOT NULL DEFAULT 'all',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await query(`INSERT IGNORE INTO packages (code, name, price_thb, duration_days, max_accounts, max_campaigns, details, status)
    VALUES
      ('starter', 'Starter', 990, 30, 2, 20, 'เหมาะสำหรับเริ่มต้น ดูแลได้ 2 บัญชีโฆษณา Facebook', 'active'),
      ('standard', 'Standard', 1990, 30, 5, 100, 'แพ็กเกจหลักสำหรับทีมยิงแอด Facebook ต่อเนื่อง', 'active'),
      ('pro', 'Pro', 3990, 30, 20, 500, 'สำหรับทีมเอเจนซี่ รองรับหลายบัญชีโฆษณา', 'active')`);

  const adminLicenseKey = process.env.ADMIN_LICENSE_KEY || "Toz-FB-2026";
  const existingAdmin = await query<{ id: number }[]>("SELECT id FROM app_users WHERE username = 'admin' LIMIT 1");
  if (existingAdmin.length === 0) {
    await query(
      "INSERT INTO app_users (username, display_name, password_hash, role, package_name, starts_at, expires_at, status) VALUES ('admin', 'Admin หลังบ้าน', NULL, 'admin', 'admin', CURRENT_DATE, DATE_ADD(CURRENT_DATE, INTERVAL 1 YEAR), 'active')",
    );
  }

  const adminRow = await query<{ id: number }[]>("SELECT id FROM app_users WHERE username = 'admin' LIMIT 1");
  const existingLicense = await query<{ id: number }[]>("SELECT id FROM license_keys WHERE label = 'Default Admin License' LIMIT 1");
  if (existingLicense.length === 0) {
    await query(
      "INSERT INTO license_keys (user_id, label, license_hash, license_key_display, package_name, starts_at, expires_at, max_accounts, status) VALUES (?, 'Default Admin License', ?, ?, 'admin', CURRENT_DATE, DATE_ADD(CURRENT_DATE, INTERVAL 1 YEAR), 999, 'active')",
      [adminRow[0].id, hashSecret(adminLicenseKey), adminLicenseKey],
    );
  } else {
    await query(
      "UPDATE license_keys SET license_hash = ?, license_key_display = ? WHERE label = 'Default Admin License' AND (license_key_display IS NULL OR license_key_display <> ?)",
      [hashSecret(adminLicenseKey), adminLicenseKey, adminLicenseKey],
    );
  }

  initialized = true;
}
