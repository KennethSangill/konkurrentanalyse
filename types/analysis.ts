import { z } from "zod";

export const crawlModeSchema = z.enum(["light", "standard"]);
export type CrawlMode = z.infer<typeof crawlModeSchema>;

export const analysisInputSchema = z.object({
  ownSite: z.string().min(1),
  competitorSites: z.array(z.string().min(1)).default([]),
  analysisName: z.string().trim().min(1).max(120).optional(),
  marketContext: z.string().trim().max(2000).optional(),
  targetCountry: z.string().trim().max(120).optional(),
  targetLanguage: z.string().trim().max(120).optional(),
  seedKeywords: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
  crawlMode: crawlModeSchema.default("standard")
});

export type AnalysisInput = z.infer<typeof analysisInputSchema>;

export const pageTypeSchema = z.enum([
  "home",
  "about",
  "services",
  "products",
  "pricing",
  "solutions",
  "industries",
  "features",
  "use-cases",
  "cases",
  "resources",
  "blog",
  "contact",
  "other"
]);

export type PageType = z.infer<typeof pageTypeSchema>;

export const structuralSignalsSchema = z.object({
  headingCount: z.number(),
  ctaCount: z.number(),
  trustSignalCount: z.number(),
  sectionEstimate: z.number(),
  pricingSignals: z.number().default(0),
  benefitSignals: z.number().default(0),
  socialProofSignals: z.number().default(0)
});

export type StructuralSignals = z.infer<typeof structuralSignalsSchema>;

export const pageSummarySchema = z.object({
  url: z.string().url(),
  pageType: pageTypeSchema,
  title: z.string().default(""),
  metaDescription: z.string().default(""),
  headings: z.array(z.string()).default([]),
  bodySummary: z.string().default(""),
  primaryCTAs: z.array(z.string()).default([]),
  trustSignals: z.array(z.string()).default([]),
  keyTopics: z.array(z.string()).default([]),
  targetAudienceHints: z.array(z.string()).default([]),
  offerHints: z.array(z.string()).default([]),
  toneHints: z.array(z.string()).default([]),
  internalLinks: z.array(z.string()).default([]),
  externalLinks: z.array(z.string()).default([]),
  structuralSignals: structuralSignalsSchema,
  crawlStatus: z.enum(["success", "failed"]).default("success"),
  extractionStatus: z.enum(["success", "partial", "failed"]).default("success"),
  errorMessage: z.string().nullable().default(null),
  metadata: z.record(z.any()).default({})
});

export type PageSummary = z.infer<typeof pageSummarySchema>;

export const siteAggregateSchema = z.object({
  likelyAudience: z.array(z.string()).default([]),
  repeatedMessages: z.array(z.string()).default([]),
  primaryOffers: z.array(z.string()).default([]),
  primaryTopics: z.array(z.string()).default([]),
  toneHints: z.array(z.string()).default([]),
  trustSignalSummary: z.array(z.string()).default([]),
  strongestCTAs: z.array(z.string()).default([]),
  likelyFunnelFocus: z.array(z.string()).default([]),
  notableIndustriesOrUseCases: z.array(z.string()).default([])
});

export type SiteAggregate = z.infer<typeof siteAggregateSchema>;

export const websiteSummarySchema = z.object({
  site: z.string(),
  normalizedDomain: z.string(),
  crawlMode: crawlModeSchema,
  pages: z.array(pageSummarySchema),
  aggregate: siteAggregateSchema,
  crawlMetadata: z.object({
    requestedPages: z.number(),
    fetchedPages: z.number(),
    failedPages: z.number(),
    skippedPages: z.number(),
    discoveredLinks: z.number(),
    durationMs: z.number(),
    notes: z.array(z.string()).default([])
  })
});

export type WebsiteSummary = z.infer<typeof websiteSummarySchema>;

export const keywordGapSchema = z.object({
  keyword: z.string(),
  competitors: z.array(z.string()),
  estimatedImportance: z.enum(["low", "medium", "high"]),
  rationale: z.string()
});

export const gapItemSchema = z.object({
  theme: z.string().optional(),
  topic: z.string().optional(),
  coveredBy: z.array(z.string()).optional(),
  mentionedBy: z.array(z.string()).optional(),
  missingOnOwnSite: z.boolean(),
  recommendation: z.string()
});

export const keywordAnalysisSchema = z.object({
  sharedKeywords: z.array(z.string()),
  ownSiteKeywords: z.array(z.string()),
  competitorOnlyKeywords: z.array(keywordGapSchema),
  ownUniqueKeywords: z.array(z.string()),
  messagingGaps: z.array(
    z.object({
      theme: z.string(),
      mentionedBy: z.array(z.string()),
      missingOnOwnSite: z.boolean(),
      recommendation: z.string()
    })
  ),
  topicCoverageGaps: z.array(
    z.object({
      topic: z.string(),
      coveredBy: z.array(z.string()),
      missingOnOwnSite: z.boolean(),
      recommendation: z.string()
    })
  )
});

export type KeywordAnalysis = z.infer<typeof keywordAnalysisSchema>;

export const brandProfileSchema = z.object({
  toneOfVoice: z.string(),
  toneTraits: z.array(z.string()),
  communicationStyle: z.array(z.string()),
  likelyBrandArchetype: z.object({
    primary: z.string(),
    secondary: z.string().nullable(),
    confidence: z.enum(["low", "medium", "high"]),
    rationale: z.string()
  }),
  brandPersonalityTraits: z.array(z.string()),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string())
});

export type BrandProfile = z.infer<typeof brandProfileSchema>;

export const icpProfileSchema = z.object({
  targetCompanySizes: z.array(z.string()),
  targetIndustries: z.array(z.string()),
  targetRoles: z.array(z.string()),
  targetMaturity: z.array(z.string()),
  likelyPrimaryICP: z.string(),
  likelySecondaryICPs: z.array(z.string()),
  painPointsAddressed: z.array(z.string()),
  jobsToBeDone: z.array(z.string()),
  evidence: z.array(z.string())
});

export type IcpProfile = z.infer<typeof icpProfileSchema>;

export const serpTopDomainSchema = z.object({
  domain: z.string(),
  position: z.number().nullable(),
  url: z.string().nullable(),
  isOwnSite: z.boolean()
});

export const serpComparisonSchema = z.object({
  keyword: z.string(),
  intent: z.enum(["informational", "commercial", "transactional", "navigational"]),
  topDomains: z.array(serpTopDomainSchema)
});

export const serpSummarySchema = z.object({
  provider: z.string(),
  hasLiveData: z.boolean(),
  generatedKeywords: z.array(z.string()),
  serpComparisons: z.array(serpComparisonSchema),
  visibilitySummary: z.object({
    ownSiteKeywordsFound: z.array(z.string()),
    competitorKeywordsFound: z.record(z.array(z.string())),
    overlapKeywords: z.array(z.string()),
    gapKeywords: z.array(z.string())
  }),
  notes: z.array(z.string()).default([])
});

export type SerpSummary = z.infer<typeof serpSummarySchema>;

export const finalAnalysisSchema = z.object({
  executiveSummary: z.string(),
  marketMessagingThemes: z.array(z.string()),
  ownSitePositioning: z.object({
    strengths: z.array(z.string()),
    weaknesses: z.array(z.string()),
    likelyPrimaryMessages: z.array(z.string()),
    toneOfVoice: z.string(),
    trustSignals: z.array(z.string()),
    ctaAssessment: z.string(),
    likelyBrandArchetype: z.string(),
    likelyICP: z.array(z.string())
  }),
  competitors: z.array(
    z.object({
      site: z.string(),
      primaryMessages: z.array(z.string()),
      targetAudience: z.array(z.string()),
      toneOfVoice: z.string(),
      trustSignals: z.array(z.string()),
      ctas: z.array(z.string()),
      communicationStrengths: z.array(z.string()),
      communicationWeaknesses: z.array(z.string()),
      visualStrengthEstimate: z.string(),
      differentiation: z.array(z.string()),
      likelyBrandArchetype: z.string(),
      likelyICP: z.array(z.string())
    })
  ),
  keywordAnalysis: z.object({
    sharedKeywords: z.array(z.string()),
    ownSiteKeywords: z.array(z.string()),
    competitorOnlyKeywords: z.array(
      z.object({
        keyword: z.string(),
        competitors: z.array(z.string()),
        estimatedImportance: z.string(),
        rationale: z.string()
      })
    ),
    ownUniqueKeywords: z.array(z.string())
  }),
  contentGaps: z.array(
    z.object({
      topic: z.string(),
      coveredBy: z.array(z.string()),
      missingOnOwnSite: z.boolean(),
      recommendation: z.string()
    })
  ),
  messagingGaps: z.array(
    z.object({
      theme: z.string(),
      mentionedBy: z.array(z.string()),
      missingOnOwnSite: z.boolean(),
      recommendation: z.string()
    })
  ),
  serpSeoInsights: z.object({
    summary: z.string(),
    overlapKeywords: z.array(z.string()),
    gapKeywords: z.array(z.string()),
    notableWinners: z.array(z.string())
  }),
  brandArchetypeInsights: z.array(z.string()),
  icpInsights: z.array(z.string()),
  messagingOpportunities: z.array(z.string()),
  positioningRecommendations: z.array(z.string()),
  quickWins: z.array(z.string()),
  risks: z.array(z.string()),
  confidenceNotes: z.array(z.string())
});

export type FinalAnalysis = z.infer<typeof finalAnalysisSchema>;

export type StoredAnalysis = {
  id: string;
  createdAt: string;
  updatedAt: string;
  analysisName: string | null;
  ownSite: string;
  competitorSites: string[];
  crawlMode: CrawlMode;
  marketContext: string | null;
  targetCountry: string | null;
  targetLanguage: string | null;
  seedKeywords: string[];
  status: string;
  errorMessage: string | null;
  domains: WebsiteSummary[];
  result: FinalAnalysis | null;
};

