const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v21.0";
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

export type MetaAdAccountInfo = {
  id: string;
  name: string;
  currency?: string;
  account_status?: number;
};

export type MetaCampaignSnapshot = {
  campaign_id: string;
  campaign_name: string;
  objective: string;
  status: string;
  effective_status: string;
  daily_budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  results: number;
  cpa: number;
  roas: number;
};

export async function verifyMetaToken(accessToken: string): Promise<{ ok: boolean; accounts?: MetaAdAccountInfo[]; error?: string }> {
  const url = `${GRAPH_BASE}/me/adaccounts?fields=id,name,currency,account_status&limit=25&access_token=${encodeURIComponent(accessToken)}`;
  const response = await fetch(url, { cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) {
    return { ok: false, error: data?.error?.message ?? "เชื่อมต่อ Meta Graph API ไม่สำเร็จ" };
  }
  return { ok: true, accounts: data.data ?? [] };
}

function extractResultsAndRoas(insight: Record<string, unknown> | undefined) {
  if (!insight) return { results: 0, roas: 0 };
  const actions = Array.isArray(insight.actions) ? insight.actions : [];
  const priorityTypes = ["purchase", "omni_purchase", "onsite_conversion.messaging_conversation_started_7d", "lead"];
  let results = 0;
  for (const type of priorityTypes) {
    const match = actions.find((a) => a && typeof a === "object" && (a as Record<string, unknown>).action_type === type) as Record<string, unknown> | undefined;
    if (match && Number(match.value ?? 0) > 0) {
      results = Number(match.value ?? 0);
      break;
    }
  }

  const roasList = Array.isArray(insight.purchase_roas) ? insight.purchase_roas : [];
  const roasEntry = roasList[0] as Record<string, unknown> | undefined;
  const roas = Number(roasEntry?.value ?? 0);
  return { results, roas };
}

export async function fetchMetaCampaignsWithInsights(
  accessToken: string,
  adAccountId: string,
): Promise<{ ok: boolean; campaigns?: MetaCampaignSnapshot[]; error?: string }> {
  const fields = "id,name,objective,status,effective_status,daily_budget,insights.date_preset(today){spend,impressions,clicks,actions,purchase_roas}";
  const url = `${GRAPH_BASE}/${encodeURIComponent(adAccountId)}/campaigns?fields=${encodeURIComponent(fields)}&limit=50&access_token=${encodeURIComponent(accessToken)}`;
  const response = await fetch(url, { cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) {
    return { ok: false, error: data?.error?.message ?? "ดึงข้อมูลแคมเปญจาก Meta ไม่สำเร็จ" };
  }

  const list = Array.isArray(data.data) ? data.data : [];
  const campaigns: MetaCampaignSnapshot[] = list.map((item: Record<string, unknown>) => {
    const insightsObj = item.insights as { data?: Array<Record<string, unknown>> } | undefined;
    const insight = insightsObj?.data?.[0];
    const spend = Number(insight?.spend ?? 0);
    const impressions = Number(insight?.impressions ?? 0);
    const clicks = Number(insight?.clicks ?? 0);
    const { results, roas } = extractResultsAndRoas(insight);
    const cpa = results > 0 ? Number((spend / results).toFixed(2)) : 0;
    const dailyBudgetMinor = Number(item.daily_budget ?? 0);

    return {
      campaign_id: String(item.id ?? ""),
      campaign_name: String(item.name ?? "Untitled"),
      objective: String(item.objective ?? ""),
      status: String(item.status ?? "PAUSED"),
      effective_status: String(item.effective_status ?? item.status ?? "PAUSED"),
      daily_budget: Number((dailyBudgetMinor / 100).toFixed(2)),
      spend,
      impressions,
      clicks,
      results,
      cpa,
      roas,
    };
  });

  return { ok: true, campaigns };
}

export async function updateMetaCampaignStatus(
  accessToken: string,
  campaignId: string,
  status: "ACTIVE" | "PAUSED",
): Promise<{ ok: boolean; error?: string }> {
  const url = `${GRAPH_BASE}/${encodeURIComponent(campaignId)}`;
  const body = new URLSearchParams({ status, access_token: accessToken });
  const response = await fetch(url, { method: "POST", body, cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) {
    return { ok: false, error: data?.error?.message ?? "อัปเดตสถานะแคมเปญไม่สำเร็จ" };
  }
  return { ok: true };
}

export async function updateMetaCampaignBudget(
  accessToken: string,
  campaignId: string,
  dailyBudgetMajor: number,
): Promise<{ ok: boolean; error?: string }> {
  const minorAmount = Math.max(100, Math.round(dailyBudgetMajor * 100));
  const url = `${GRAPH_BASE}/${encodeURIComponent(campaignId)}`;
  const body = new URLSearchParams({ daily_budget: String(minorAmount), access_token: accessToken });
  const response = await fetch(url, { method: "POST", body, cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) {
    return { ok: false, error: data?.error?.message ?? "ปรับงบประมาณแคมเปญไม่สำเร็จ" };
  }
  return { ok: true };
}

export async function createMetaCampaign(
  accessToken: string,
  adAccountId: string,
  input: { name: string; objective: string; dailyBudgetMajor: number; status: "ACTIVE" | "PAUSED" },
): Promise<{ ok: boolean; campaignId?: string; error?: string }> {
  const minorAmount = Math.max(100, Math.round(input.dailyBudgetMajor * 100));
  const url = `${GRAPH_BASE}/${encodeURIComponent(adAccountId)}/campaigns`;
  const body = new URLSearchParams({
    name: input.name,
    objective: input.objective,
    status: input.status,
    special_ad_categories: JSON.stringify([]),
    daily_budget: String(minorAmount),
    access_token: accessToken,
  });
  const response = await fetch(url, { method: "POST", body, cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error || !data.id) {
    return { ok: false, error: data?.error?.message ?? "สร้างแคมเปญ Meta ไม่สำเร็จ" };
  }
  return { ok: true, campaignId: String(data.id) };
}
