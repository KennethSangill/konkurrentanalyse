import { compareSharedAndUnique, dedupeSemanticList } from "@/lib/analysis/comparison";
import { extractWeightedKeywords, normalizePhrase } from "@/lib/utils/text";
import { KeywordAnalysis, PageSummary, SerpSummary, WebsiteSummary } from "@/types/analysis";

const pageTypeWeight = (page: PageSummary): number => {
  switch (page.pageType) {
    case "home":
      return 2.4;
    case "services":
    case "products":
    case "solutions":
    case "pricing":
    case "features":
    case "industries":
    case "use-cases":
      return 2.8;
    case "cases":
    case "resources":
      return 1.8;
    case "blog":
      return 1.1;
    default:
      return 1.3;
  }
};

export const extractSearchTerms = (summary: WebsiteSummary, max = 24): string[] => {
  const weightedInputs = [
    ...summary.pages.flatMap((page) => {
      const baseWeight = pageTypeWeight(page);
      return [
        { text: page.title, weight: baseWeight * 3.2 },
        { text: page.metaDescription, weight: baseWeight * 2.2 },
        ...page.headings.map((heading, index) => ({
          text: heading,
          weight: baseWeight * (index === 0 ? 2.8 : 2.1)
        })),
        ...page.keyTopics.map((topic) => ({ text: topic, weight: baseWeight * 2.4 })),
        ...page.offerHints.map((offer) => ({ text: offer, weight: baseWeight * 2.5 })),
        ...page.targetAudienceHints.map((hint) => ({ text: hint, weight: baseWeight * 1.6 })),
        ...page.primaryCTAs.map((cta) => ({ text: cta, weight: baseWeight * 1.2 })),
        { text: page.bodySummary, weight: baseWeight * 1.1 }
      ];
    }),
    ...summary.aggregate.primaryOffers.map((offer) => ({ text: offer, weight: 3.4 })),
    ...summary.aggregate.primaryTopics.map((topic) => ({ text: topic, weight: 3.1 })),
    ...summary.aggregate.repeatedMessages.map((message) => ({ text: message, weight: 2.3 }))
  ];

  return dedupeSemanticList(extractWeightedKeywords(weightedInputs, max), max);
};

const sharedTopicSignals = (ownSite: WebsiteSummary, competitors: WebsiteSummary[]) =>
  dedupeSemanticList(
    competitors
      .flatMap((summary) => summary.aggregate.primaryTopics)
      .filter((topic) =>
        ownSite.aggregate.primaryTopics.some((ownTopic) => normalizePhrase(ownTopic) === normalizePhrase(topic))
      ),
    15
  );

const inferImportance = (
  keyword: string,
  competitorCount: number,
  serpSummary: SerpSummary
): "low" | "medium" | "high" => {
  const normalizedKeyword = normalizePhrase(keyword);

  if (serpSummary.visibilitySummary.gapKeywords.some((item) => normalizePhrase(item) === normalizedKeyword)) {
    return "high";
  }

  if (
    competitorCount > 1 ||
    /(pris|pricing|demo|trial|platform|software|service|services|l.sning|automation|analyse)/i.test(
      normalizedKeyword
    )
  ) {
    return "high";
  }

  if (competitorCount === 1) {
    return "medium";
  }

  return "low";
};

export const buildKeywordAnalysis = (
  ownSite: WebsiteSummary,
  competitors: WebsiteSummary[],
  serpSummary: SerpSummary
): KeywordAnalysis => {
  const ownKeywords = extractSearchTerms(ownSite, 28);
  const competitorMap = Object.fromEntries(
    competitors.map((summary) => [summary.normalizedDomain, extractSearchTerms(summary, 28)])
  );
  const comparison = compareSharedAndUnique(ownKeywords, competitorMap);
  const sharedTopics = sharedTopicSignals(ownSite, competitors);
  const topicCoverageGaps = dedupeSemanticList(
    competitors.flatMap((summary) => summary.aggregate.primaryTopics).filter((topic) => {
      const normalizedTopic = normalizePhrase(topic);
      return !ownSite.aggregate.primaryTopics.some((ownTopic) => normalizePhrase(ownTopic) === normalizedTopic);
    }),
    12
  ).map((topic) => ({
    topic,
    coveredBy: competitors
      .filter((summary) =>
        summary.aggregate.primaryTopics.some((candidate) => normalizePhrase(candidate) === normalizePhrase(topic))
      )
      .map((summary) => summary.normalizedDomain),
    missingOnOwnSite: true,
    recommendation: `Consider adding clearer coverage for "${topic}" on a commercial or educational page.`
  }));

  const messagingGaps = dedupeSemanticList(
    competitors.flatMap((summary) => summary.aggregate.repeatedMessages).filter((message) => {
      const normalizedMessage = normalizePhrase(message);
      return !ownSite.aggregate.repeatedMessages.some((ownMessage) => normalizePhrase(ownMessage) === normalizedMessage);
    }),
    10
  ).map((theme) => ({
    theme,
    mentionedBy: competitors
      .filter((summary) =>
        summary.aggregate.repeatedMessages.some((candidate) => normalizePhrase(candidate) === normalizePhrase(theme))
      )
      .map((summary) => summary.normalizedDomain),
    missingOnOwnSite: true,
    recommendation: `Test whether "${theme}" belongs in your positioning or proof messaging.`
  }));

  return {
    sharedKeywords: dedupeSemanticList([...comparison.shared, ...sharedTopics], 20),
    ownSiteKeywords: ownKeywords,
    competitorOnlyKeywords: Array.from(comparison.competitorOnly.entries())
      .slice(0, 16)
      .map(([keyword, domains]) => ({
        keyword,
        competitors: dedupeSemanticList(domains, 10),
        estimatedImportance: inferImportance(keyword, domains.length, serpSummary),
        rationale:
          domains.length > 1
            ? "Appears across multiple competitors and on high-intent pages, which suggests broader market relevance."
            : "Appears on competitor messaging but is not clearly represented on the own site."
      })),
    ownUniqueKeywords: comparison.ownUnique,
    messagingGaps,
    topicCoverageGaps
  };
};
