import { query } from "@/server/db/pool";
import { fetchMetaCampaignsWithInsights, updateMetaCampaignBudget, updateMetaCampaignStatus } from "@/server/meta/client";

type AccountRow = {
  id: number;
  ad_account_id: string;
  access_token: string;
};

type CampaignRow = {
  id: number;
  fb_account_id: number;
  campaign_id: string;
  campaign_name: string;
  status: string;
  daily_budget: string | number;
  spend: string | number;
  results: number;
  cpa: string | number;
  roas: string | number;
};

type RuleRow = {
  id: number;
  fb_account_id: number;
  name: string;
  rule_type: "stop_loss" | "scale_budget";
  target_campaign_id: string | null;
  condition_json: string | Record<string, unknown>;
  action_json: string | Record<string, unknown>;
  cooldown_minutes: number;
  dry_run: number;
  enabled: number;
  last_run_at: Date | string | null;
};

function parseJson(val: string | Record<string, unknown>): Record<string, unknown> {
  if (typeof val === "object" && val !== null) return val;
  try {
    return JSON.parse(String(val)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

async function writeLog(userId: number, ruleId: number | null, level: string, action: string, message: string) {
  await query(
    "INSERT INTO fb_bot_logs (user_id, rule_id, level, action, message) VALUES (?, ?, ?, ?, ?)",
    [userId, ruleId, level, action, message],
  );
}

export async function syncAccountCampaigns(userId: number, fbAccountId: number) {
  const accounts = await query<AccountRow[]>(
    "SELECT id, ad_account_id, access_token FROM fb_ad_accounts WHERE id = ? AND user_id = ? LIMIT 1",
    [fbAccountId, userId],
  );
  if (accounts.length === 0) return { ok: false, error: "ไม่พบบัญชีโฆษณา", synced: 0 };

  const account = accounts[0];
  const fetched = await fetchMetaCampaignsWithInsights(account.access_token, account.ad_account_id);
  if (!fetched.ok || !fetched.campaigns) {
    await writeLog(userId, null, "error", "sync_campaigns", fetched.error ?? "Sync failed");
    return { ok: false, error: fetched.error ?? "Sync failed", synced: 0 };
  }

  for (const camp of fetched.campaigns) {
    await query(
      `INSERT INTO fb_campaign_snapshots
        (user_id, fb_account_id, campaign_id, campaign_name, objective, status, effective_status, daily_budget, spend, impressions, clicks, results, cpa, roas)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        campaign_name = VALUES(campaign_name),
        objective = VALUES(objective),
        status = VALUES(status),
        effective_status = VALUES(effective_status),
        daily_budget = VALUES(daily_budget),
        spend = VALUES(spend),
        impressions = VALUES(impressions),
        clicks = VALUES(clicks),
        results = VALUES(results),
        cpa = VALUES(cpa),
        roas = VALUES(roas)`,
      [
        userId,
        account.id,
        camp.campaign_id,
        camp.campaign_name,
        camp.objective,
        camp.status,
        camp.effective_status,
        camp.daily_budget,
        camp.spend,
        camp.impressions,
        camp.clicks,
        camp.results,
        camp.cpa,
        camp.roas,
      ],
    );
  }

  await query("UPDATE fb_ad_accounts SET last_synced_at = NOW() WHERE id = ?", [account.id]);
  return { ok: true, synced: fetched.campaigns.length };
}

export async function evaluateUserRules(userId: number) {
  const rules = await query<RuleRow[]>(
    "SELECT * FROM fb_campaign_rules WHERE user_id = ? AND enabled = 1 ORDER BY id ASC",
    [userId],
  );

  let checked = 0;
  let triggered = 0;
  let skippedCooldown = 0;

  for (const rule of rules) {
    if (rule.last_run_at) {
      const elapsedMs = Date.now() - new Date(rule.last_run_at).getTime();
      if (elapsedMs < rule.cooldown_minutes * 60 * 1000) {
        skippedCooldown += 1;
        continue;
      }
    }

    const accounts = await query<AccountRow[]>(
      "SELECT id, ad_account_id, access_token FROM fb_ad_accounts WHERE id = ? AND user_id = ? LIMIT 1",
      [rule.fb_account_id, userId],
    );
    if (accounts.length === 0) continue;
    const account = accounts[0];

    const campaigns = await query<CampaignRow[]>(
      rule.target_campaign_id
        ? "SELECT * FROM fb_campaign_snapshots WHERE user_id = ? AND fb_account_id = ? AND campaign_id = ?"
        : "SELECT * FROM fb_campaign_snapshots WHERE user_id = ? AND fb_account_id = ? AND status = 'ACTIVE'",
      rule.target_campaign_id ? [userId, rule.fb_account_id, rule.target_campaign_id] : [userId, rule.fb_account_id],
    );

    const cond = parseJson(rule.condition_json);
    const act = parseJson(rule.action_json);

    for (const camp of campaigns) {
      checked += 1;
      const spend = Number(camp.spend ?? 0);
      const results = Number(camp.results ?? 0);
      const cpa = Number(camp.cpa ?? 0);
      const roas = Number(camp.roas ?? 0);
      const dailyBudget = Number(camp.daily_budget ?? 0);

      if (rule.rule_type === "stop_loss" && camp.status === "ACTIVE") {
        const minSpend = Number(cond.min_spend ?? 0);
        const maxResults = Number(cond.max_results ?? 0);
        const maxCpa = Number(cond.max_cpa ?? 0);

        const hitNoResults = spend >= minSpend && results <= maxResults;
        const hitHighCpa = maxCpa > 0 && spend >= minSpend && cpa > maxCpa;

        if (hitNoResults || hitHighCpa) {
          triggered += 1;
          if (rule.dry_run) {
            await writeLog(userId, rule.id, "info", "dry_run_pause", `[DRY-RUN] กฎ "${rule.name}" จะสั่งหยุด "${camp.campaign_name}" (Spend: ${spend}, Results: ${results}, CPA: ${cpa})`);
          } else {
            const res = await updateMetaCampaignStatus(account.access_token, camp.campaign_id, "PAUSED");
            if (res.ok) {
              await query("UPDATE fb_campaign_snapshots SET status = 'PAUSED' WHERE id = ?", [camp.id]);
              await writeLog(userId, rule.id, "warning", "pause_campaign", `กฎ "${rule.name}" สั่งหยุด "${camp.campaign_name}" สำเร็จ (Spend: ${spend}, CPA: ${cpa})`);
            } else {
              await writeLog(userId, rule.id, "error", "pause_campaign", `กฎ "${rule.name}" สั่งหยุด "${camp.campaign_name}" ไม่สำเร็จ: ${res.error}`);
            }
          }
        }
      }

      if (rule.rule_type === "scale_budget" && camp.status === "ACTIVE" && dailyBudget > 0) {
        const minResults = Number(cond.min_results ?? 1);
        const minRoas = Number(cond.min_roas ?? 0);
        const maxCpa = Number(cond.max_cpa ?? 0);
        const scalePercent = Number(act.scale_percent ?? 20);
        const maxBudget = Number(act.max_daily_budget ?? 10000);

        const roasOk = minRoas <= 0 || roas >= minRoas;
        const cpaOk = maxCpa <= 0 || (cpa > 0 && cpa <= maxCpa);

        if (results >= minResults && roasOk && cpaOk) {
          const nextBudget = Math.min(maxBudget, Number((dailyBudget * (1 + scalePercent / 100)).toFixed(2)));
          if (nextBudget > dailyBudget) {
            triggered += 1;
            if (rule.dry_run) {
              await writeLog(userId, rule.id, "info", "dry_run_scale", `[DRY-RUN] กฎ "${rule.name}" จะเพิ่มงบ "${camp.campaign_name}" จาก ${dailyBudget} -> ${nextBudget}`);
            } else {
              const res = await updateMetaCampaignBudget(account.access_token, camp.campaign_id, nextBudget);
              if (res.ok) {
                await query("UPDATE fb_campaign_snapshots SET daily_budget = ? WHERE id = ?", [nextBudget, camp.id]);
                await writeLog(userId, rule.id, "success", "scale_budget", `กฎ "${rule.name}" เพิ่มงบ "${camp.campaign_name}" จาก ${dailyBudget} -> ${nextBudget} สำเร็จ`);
              } else {
                await writeLog(userId, rule.id, "error", "scale_budget", `กฎ "${rule.name}" เพิ่มงบไม่สำเร็จ: ${res.error}`);
              }
            }
          }
        }
      }
    }

    await query("UPDATE fb_campaign_rules SET last_run_at = NOW() WHERE id = ?", [rule.id]);
  }

  return { checked, triggered, skippedCooldown };
}
