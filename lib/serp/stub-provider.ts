import { dedupeSemanticList } from "@/lib/analysis/comparison";
import { extractSearchTerms } from "@/lib/analysis/keywords";
import { SerpProvider } from "@/lib/serp/provider";
import { normalizePhrase } from "@/lib/utils/text";
import { SerpSummary, WebsiteSummary } from "@/types/analysis";

const inferIntent = (keyword: string): SerpSummary["serpComparisons"][number]["intent"] => {
  const normalizedKeyword = normalizePhrase(keyword);

  if (/(price|pricing|pris|buy|k.b|koeb|quote|tilbud|demo|trial)/i.test(normalizedKeyword)) {
    return "transactional";
  }
  if (/(best|software|platform|solution|service|tool|analyse|l.sning)/i.test(normalizedKeyword)) {
    return "commercial";
  }
  if (/(login|brand|company name|firmanavn)/i.test(normalizedKeyword)) {
    return "navigational";
  }
  return "informational";
};

const collectKeywordCandidates = (summary: WebsiteSummary): string[] => extractSearchTerms(summary, 20);

export class StubSerpProvider implements SerpProvider {
  providerName = "stub";

  hasLiveData = false;

  async compareKeywords(input: {
    ownSite: WebsiteSummary;
    competitors: WebsiteSummary[];
    seedKeywords?: string[];
  }): Promise<SerpSummary> {
    const generatedKeywords = dedupeSemanticList(
      [
        ...(input.seedKeywords ?? []),
        ...collectKeywordCandidates(input.ownSite),
        ...input.competitors.flatMap(collectKeywordCandidates)
      ],
      24
    );

    const serpComparisons = generatedKeywords.slice(0, 24).map((keyword) => {
      const normalizedKeyword = normalizePhrase(keyword);
      const topDomains = [input.ownSite, ...input.competitors]
        .filter((summary) =>
          [
            summary.aggregate.primaryTopics,
            summary.aggregate.repeatedMessages,
            summary.pages.flatMap((page) => page.keyTopics),
            summary.pages.flatMap((page) => page.headings),
            summary.pages.flatMap((page) => page.offerHints)
          ]
            .flat()
            .some((item) => {
              const normalizedItem = normalizePhrase(item);
              return normalizedItem.includes(normalizedKeyword) || normalizedKeyword.includes(normalizedItem);
            })
        )
        .map((summary) => ({
          domain: summary.normalizedDomain,
          position: null,
          url:
            summary.pages.find((page) =>
              normalizePhrase([page.title, page.metaDescription, ...page.headings, ...page.keyTopics].join(" ")).includes(
                normalizedKeyword
              )
            )?.url ?? null,
          isOwnSite: summary.normalizedDomain === input.ownSite.normalizedDomain
        }));

      return {
        keyword,
        intent: inferIntent(keyword),
        topDomains
      };
    });

    const ownSiteKeywordsFound = serpComparisons
      .filter((comparison) => comparison.topDomains.some((domain) => domain.isOwnSite))
      .map((comparison) => comparison.keyword);
    const competitorKeywordsFound = Object.fromEntries(
      input.competitors.map((summary) => [
        summary.normalizedDomain,
        serpComparisons
          .filter((comparison) => comparison.topDomains.some((domain) => domain.domain === summary.normalizedDomain))
          .map((comparison) => comparison.keyword)
      ])
    );
    const overlapKeywords = generatedKeywords.filter(
      (keyword) =>
        ownSiteKeywordsFound.includes(keyword) &&
        Object.values(competitorKeywordsFound).some((keywords) => keywords.includes(keyword))
    );
    const gapKeywords = generatedKeywords.filter(
      (keyword) =>
        !ownSiteKeywordsFound.includes(keyword) &&
        Object.values(competitorKeywordsFound).some((keywords) => keywords.includes(keyword))
    );

    return {
      provider: this.providerName,
      hasLiveData: this.hasLiveData,
      generatedKeywords,
      serpComparisons,
      visibilitySummary: {
        ownSiteKeywordsFound,
        competitorKeywordsFound,
        overlapKeywords: dedupeSemanticList(overlapKeywords, 20),
        gapKeywords: dedupeSemanticList(gapKeywords, 20)
      },
      notes: ["SERP data is estimated from website content because no live SERP provider is configured."]
    };
  }
}
