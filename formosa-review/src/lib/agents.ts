export const AGENT_ROLES = [
  "entrepreneur",
  "seo_analyst",
  "traffic_analyst",
  "listing_researcher",
  "content_researcher",
  "qa_checker",
] as const;

export type AgentRole = (typeof AGENT_ROLES)[number];

export const AGENT_META: Record<
  AgentRole,
  { zh: string; en: string; task: string; dailyLimit: number; intervalHours: number }
> = {
  entrepreneur: {
    zh: "創業顧問",
    en: "Entrepreneur",
    task: "Draft category gaps from approved listing counts. Never invent demand stories.",
    dailyLimit: 20,
    intervalHours: 24,
  },
  seo_analyst: {
    zh: "SEO 分析",
    en: "SEO Analyst",
    task: "Draft title and internal-link suggestions from on-site pages only.",
    dailyLimit: 20,
    intervalHours: 24,
  },
  traffic_analyst: {
    zh: "流量與紀錄分析",
    en: "Traffic/Log Analyst",
    task: "Summarize first-party page view counts. No third-party scraping.",
    dailyLimit: 15,
    intervalHours: 12,
  },
  listing_researcher: {
    zh: "名單研究員",
    en: "Listing Researcher",
    task: "Queue public-source research notes for admins. Do not create listings automatically.",
    dailyLimit: 15,
    intervalHours: 24,
  },
  content_researcher: {
    zh: "內容研究員",
    en: "Content Researcher",
    task: "Draft category explainers from existing approved copy. Do not draft customer reviews.",
    dailyLimit: 15,
    intervalHours: 24,
  },
  qa_checker: {
    zh: "品質檢查",
    en: "QA Checker",
    task: "Flag sample-data leaks, missing canonicals, and reviews that look unpublished.",
    dailyLimit: 30,
    intervalHours: 6,
  },
};

const FORBIDDEN = [/scrape/i, /publish review/i, /invent/i];

export function agentMayRun(spentToday: number, role: AgentRole) {
  return spentToday < AGENT_META[role].dailyLimit;
}

export function agentDraftIsAllowed(body: string) {
  return !FORBIDDEN.some((pattern) => pattern.test(body));
}

export function nextRun(from: Date, hours: number) {
  return new Date(from.getTime() + hours * 60 * 60 * 1000);
}
