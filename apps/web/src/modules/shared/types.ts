export type FbAccount = {
  id: number;
  account_name: string;
  ad_account_id: string;
  currency: string | null;
  account_status: string;
  last_synced_at?: string | null;
};

export type FbCampaign = {
  id: number;
  fb_account_id: number;
  campaign_id: string;
  campaign_name: string;
  objective: string | null;
  status: string;
  effective_status: string;
  daily_budget: string | number;
  spend: string | number;
  impressions: number;
  clicks: number;
  results: number;
  cpa: string | number;
  roas: string | number;
  synced_at: string;
};

export type FbRule = {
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
  last_run_at: string | null;
};

export type FbLog = {
  id: number;
  rule_id: number | null;
  level: string;
  action: string;
  message: string;
  created_at: string;
};
