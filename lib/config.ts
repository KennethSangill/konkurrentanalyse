const toNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const appConfig = {
  openAiApiKey: process.env.OPENAI_API_KEY ?? "",
  openAiModel: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
  openAiTimeoutMs: toNumber(process.env.OPENAI_TIMEOUT_MS, 60_000),
  serpProvider: process.env.SERP_PROVIDER ?? "stub",
  serpApiKey: process.env.SERP_API_KEY ?? "",
  httpTimeoutMs: toNumber(process.env.HTTP_TIMEOUT_MS, 15_000),
  domainTimeoutMs: toNumber(process.env.DOMAIN_TIMEOUT_MS, 45_000),
  crawlCapLight: toNumber(process.env.CRAWL_CAP_LIGHT, 15),
  crawlCapStandard: toNumber(process.env.CRAWL_CAP_STANDARD, 30),
  maxCompetitors: toNumber(process.env.MAX_COMPETITORS, 10)
} as const;

export const hasOpenAiKey = Boolean(appConfig.openAiApiKey);

