import { ensureWebSchema } from "@/server/db/schema";
import { query } from "@/server/db/pool";
import { evaluateUserRules, syncAccountCampaigns } from "@/server/engine/evaluator";

const globalForScheduler = globalThis as typeof globalThis & {
  __adsFbSchedulerStarted?: boolean;
  __adsFbSchedulerRunning?: boolean;
};

async function runCycle() {
  if (globalForScheduler.__adsFbSchedulerRunning) return;
  globalForScheduler.__adsFbSchedulerRunning = true;
  try {
    await ensureWebSchema();
    const activeUsers = await query<{ user_id: number }[]>(
      "SELECT DISTINCT user_id FROM fb_campaign_rules WHERE enabled = 1",
    );
    for (const row of activeUsers) {
      const accounts = await query<{ id: number }[]>(
        "SELECT id FROM fb_ad_accounts WHERE user_id = ?",
        [row.user_id],
      );
      for (const acc of accounts) {
        await syncAccountCampaigns(row.user_id, acc.id).catch(() => undefined);
      }
      await evaluateUserRules(row.user_id).catch(() => undefined);
    }
  } catch {
    // Ignore transient startup DB errors before MariaDB is ready
  } finally {
    globalForScheduler.__adsFbSchedulerRunning = false;
  }
}

export function startBotScheduler() {
  if (globalForScheduler.__adsFbSchedulerStarted) return;
  globalForScheduler.__adsFbSchedulerStarted = true;
  const intervalMs = 5 * 60 * 1000;
  setInterval(() => {
    void runCycle();
  }, intervalMs);
}
