import { WebsiteSummary } from "@/types/analysis";

const canonicalize = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

export const dedupeSemanticList = (items: string[], max = 20): string[] => {
  const seen = new Set<string>();
  const results: string[] = [];

  for (const item of items) {
    const normalized = canonicalize(item);
    if (!normalized || seen.has(normalized)) {
      continue;
    }

    seen.add(normalized);
    results.push(item.trim());

    if (results.length >= max) {
      break;
    }
  }

  return results;
};

export const compareSharedAndUnique = (ownItems: string[], competitorMap: Record<string, string[]>) => {
  const ownSet = new Set(ownItems.map(canonicalize));
  const competitorEntries = Object.entries(competitorMap);
  const shared = new Set<string>();
  const competitorOnly = new Map<string, string[]>();

  for (const [domain, items] of competitorEntries) {
    for (const item of items) {
      const normalized = canonicalize(item);
      if (!normalized) {
        continue;
      }

      if (ownSet.has(normalized)) {
        shared.add(item);
        continue;
      }

      competitorOnly.set(normalized, [...(competitorOnly.get(normalized) ?? []), domain]);
    }
  }

  const ownUnique = ownItems.filter((item) => {
    const normalized = canonicalize(item);
    return normalized && !competitorEntries.some(([, items]) => items.map(canonicalize).includes(normalized));
  });

  return {
    shared: dedupeSemanticList(Array.from(shared), 20),
    ownUnique: dedupeSemanticList(ownUnique, 20),
    competitorOnly
  };
};

export const collectPageSignals = (summary: WebsiteSummary) => ({
  ctas: dedupeSemanticList(summary.pages.flatMap((page) => page.primaryCTAs), 20),
  trustSignals: dedupeSemanticList(summary.pages.flatMap((page) => page.trustSignals), 20),
  audienceHints: dedupeSemanticList(summary.pages.flatMap((page) => page.targetAudienceHints), 20),
  topics: dedupeSemanticList(summary.pages.flatMap((page) => page.keyTopics), 20),
  toneHints: dedupeSemanticList(summary.pages.flatMap((page) => page.toneHints), 20)
});
