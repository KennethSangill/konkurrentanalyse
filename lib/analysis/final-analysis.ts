import { dedupeSemanticList } from "@/lib/analysis/comparison";
import { BrandProfile, FinalAnalysis, IcpProfile, KeywordAnalysis, SerpSummary, WebsiteSummary } from "@/types/analysis";

type BuildFinalAnalysisInput = {
  ownSite: WebsiteSummary;
  competitors: WebsiteSummary[];
  keywordAnalysis: KeywordAnalysis;
  serpSummary: SerpSummary;
  brandProfiles: Record<string, BrandProfile>;
  icpProfiles: Record<string, IcpProfile>;
  note?: string;
};

export const buildHeuristicFinalAnalysis = ({
  ownSite,
  competitors,
  keywordAnalysis,
  serpSummary,
  brandProfiles,
  icpProfiles,
  note
}: BuildFinalAnalysisInput): FinalAnalysis => {
  const ownBrand = brandProfiles[ownSite.normalizedDomain];
  const ownIcp = icpProfiles[ownSite.normalizedDomain];
  const competitorCards = competitors.map((summary) => {
    const brand = brandProfiles[summary.normalizedDomain];
    const icp = icpProfiles[summary.normalizedDomain];
    const hasStrongStructure = summary.pages.some(
      (page) => page.structuralSignals.headingCount >= 4 && page.structuralSignals.sectionEstimate >= 4
    );

    return {
      site: summary.site,
      primaryMessages: summary.aggregate.repeatedMessages.slice(0, 5),
      targetAudience: summary.aggregate.likelyAudience.slice(0, 5),
      toneOfVoice: brand.toneOfVoice,
      trustSignals: summary.aggregate.trustSignalSummary.slice(0, 5),
      ctas: summary.aggregate.strongestCTAs.slice(0, 5),
      communicationStrengths: brand.strengths,
      communicationWeaknesses: brand.weaknesses,
      visualStrengthEstimate: hasStrongStructure
        ? "Looks structurally mature based on page hierarchy and signal density, but this is not a visual audit."
        : "Limited structural cues make the visual strength estimate uncertain.",
      differentiation: dedupeSemanticList(
        [
          ...summary.aggregate.primaryOffers.filter((offer) => !ownSite.aggregate.primaryOffers.includes(offer)),
          ...summary.aggregate.primaryTopics.filter((topic) => !ownSite.aggregate.primaryTopics.includes(topic))
        ],
        5
      ),
      likelyBrandArchetype: brand.likelyBrandArchetype.primary,
      likelyICP: dedupeSemanticList([icp.likelyPrimaryICP, ...icp.likelySecondaryICPs], 4)
    };
  });

  return {
    executiveSummary: `The own site competes primarily on ${ownSite.aggregate.primaryOffers.slice(0, 2).join(" and ") || "core commercial messaging"}, while competitors put more weight on ${keywordAnalysis.competitorOnlyKeywords
      .slice(0, 3)
      .map((item) => item.keyword)
      .join(", ") || "adjacent themes"}.`,
    marketMessagingThemes: dedupeSemanticList(
      [...ownSite.aggregate.repeatedMessages, ...competitors.flatMap((summary) => summary.aggregate.repeatedMessages)],
      8
    ),
    ownSitePositioning: {
      strengths: ownBrand.strengths,
      weaknesses: ownBrand.weaknesses,
      likelyPrimaryMessages: ownSite.aggregate.repeatedMessages.slice(0, 6),
      toneOfVoice: ownBrand.toneOfVoice,
      trustSignals: ownSite.aggregate.trustSignalSummary.slice(0, 6),
      ctaAssessment: ownSite.aggregate.strongestCTAs.length
        ? `Primary CTA pattern leans on ${ownSite.aggregate.strongestCTAs.slice(0, 3).join(", ")}.`
        : "CTA pattern is weak or unclear from the crawled pages.",
      likelyBrandArchetype: ownBrand.likelyBrandArchetype.primary,
      likelyICP: dedupeSemanticList([ownIcp.likelyPrimaryICP, ...ownIcp.likelySecondaryICPs], 4)
    },
    competitors: competitorCards,
    keywordAnalysis: {
      sharedKeywords: keywordAnalysis.sharedKeywords,
      ownSiteKeywords: keywordAnalysis.ownSiteKeywords,
      competitorOnlyKeywords: keywordAnalysis.competitorOnlyKeywords.map((item) => ({
        keyword: item.keyword,
        competitors: item.competitors,
        estimatedImportance: item.estimatedImportance,
        rationale: item.rationale
      })),
      ownUniqueKeywords: keywordAnalysis.ownUniqueKeywords
    },
    contentGaps: keywordAnalysis.topicCoverageGaps,
    messagingGaps: keywordAnalysis.messagingGaps,
    serpSeoInsights: {
      summary: serpSummary.hasLiveData
        ? "Live SERP data was used to compare visibility across tracked keywords."
        : "SERP insights are estimated from on-site messaging because no live SERP provider is configured.",
      overlapKeywords: serpSummary.visibilitySummary.overlapKeywords,
      gapKeywords: serpSummary.visibilitySummary.gapKeywords,
      notableWinners: competitors
        .filter((summary) => {
          const found = serpSummary.visibilitySummary.competitorKeywordsFound[summary.normalizedDomain] ?? [];
          return found.length > serpSummary.visibilitySummary.ownSiteKeywordsFound.length;
        })
        .map((summary) => summary.normalizedDomain)
        .slice(0, 4)
    },
    brandArchetypeInsights: dedupeSemanticList(
      [ownSite, ...competitors].map((summary) => {
        const brand = brandProfiles[summary.normalizedDomain];
        return `${summary.normalizedDomain} reads most like ${brand.likelyBrandArchetype.primary} with ${brand.likelyBrandArchetype.confidence} confidence.`;
      }),
      8
    ),
    icpInsights: dedupeSemanticList(
      [ownSite, ...competitors].map((summary) => {
        const icp = icpProfiles[summary.normalizedDomain];
        return `${summary.normalizedDomain} appears to target ${icp.likelyPrimaryICP}.`;
      }),
      8
    ),
    messagingOpportunities: dedupeSemanticList(
      [
        ...keywordAnalysis.messagingGaps.map((gap) => gap.recommendation),
        ownSite.aggregate.trustSignalSummary.length < 3 ? "Add more concrete proof points close to core conversion pages." : "",
        ownSite.pages.some((page) => page.pageType === "pricing") ? "" : "Consider a clearer pricing or packaging explanation page."
      ].filter(Boolean),
      8
    ),
    positioningRecommendations: dedupeSemanticList(
      [
        ...keywordAnalysis.topicCoverageGaps.map((gap) => gap.recommendation),
        "Tighten primary message repetition across homepage, services, and solution pages.",
        "Align CTA language to the strongest buying intent you want to create."
      ],
      8
    ),
    quickWins: dedupeSemanticList(
      [
        keywordAnalysis.competitorOnlyKeywords[0]
          ? `Address "${keywordAnalysis.competitorOnlyKeywords[0].keyword}" with a dedicated section or page.`
          : "",
        ownSite.aggregate.trustSignalSummary.length < 2 ? "Bring trust signals higher on the homepage." : "",
        ownSite.aggregate.strongestCTAs.length < 2 ? "Standardize CTA language across key pages." : ""
      ].filter(Boolean),
      6
    ),
    risks: dedupeSemanticList(
      [
        ownSite.crawlMetadata.fetchedPages < 3 ? "Limited own-site crawl data lowers confidence in the analysis." : "",
        competitors.some((summary) => summary.crawlMetadata.fetchedPages < 3)
          ? "At least one competitor had sparse crawl coverage, which can distort gap analysis."
          : "",
        !serpSummary.hasLiveData ? "SEO visibility insights are estimated, not verified against live rankings." : ""
      ].filter(Boolean),
      6
    ),
    confidenceNotes: dedupeSemanticList(
      [
        note ?? "",
        ...serpSummary.notes,
        "Visual strength estimates are based on structure and content signals only, not screenshots or image analysis."
      ].filter(Boolean),
      8
    )
  };
};

