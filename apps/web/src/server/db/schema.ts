import { query } from "@/server/db/pool";

let initialized = false;

export async function ensureWebSchema() {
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

  await query(`CREATE TABLE IF NOT EXISTS fb_ad_accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    account_name VARCHAR(160) NOT NULL,
    ad_account_id VARCHAR(64) NOT NULL,
    access_token TEXT NOT NULL,
    currency VARCHAR(16) NULL,
    account_status VARCHAR(32) NOT NULL DEFAULT 'pending',
    last_synced_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await query(`CREATE TABLE IF NOT EXISTS fb_campaign_snapshots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    fb_account_id INT NOT NULL,
    campaign_id VARCHAR(64) NOT NULL,
    campaign_name VARCHAR(255) NOT NULL,
    objective VARCHAR(64) NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PAUSED',
    effective_status VARCHAR(32) NOT NULL DEFAULT 'PAUSED',
    daily_budget DECIMAL(12,2) NOT NULL DEFAULT 0,
    spend DECIMAL(12,2) NOT NULL DEFAULT 0,
    impressions INT NOT NULL DEFAULT 0,
    clicks INT NOT NULL DEFAULT 0,
    results INT NOT NULL DEFAULT 0,
    cpa DECIMAL(12,2) NOT NULL DEFAULT 0,
    roas DECIMAL(8,2) NOT NULL DEFAULT 0,
    synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_user_campaign (user_id, campaign_id)
  )`);

  await query(`CREATE TABLE IF NOT EXISTS fb_campaign_rules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    fb_account_id INT NOT NULL,
    name VARCHAR(180) NOT NULL,
    rule_type VARCHAR(32) NOT NULL,
    target_campaign_id VARCHAR(64) NULL,
    condition_json JSON NOT NULL,
    action_json JSON NOT NULL,
    cooldown_minutes INT NOT NULL DEFAULT 30,
    dry_run TINYINT(1) NOT NULL DEFAULT 1,
    enabled TINYINT(1) NOT NULL DEFAULT 1,
    last_run_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await query(`CREATE TABLE IF NOT EXISTS fb_bot_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    rule_id INT NULL,
    level VARCHAR(16) NOT NULL DEFAULT 'info',
    action VARCHAR(64) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  initialized = true;
}
