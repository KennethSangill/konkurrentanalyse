import OpenAI from "openai";

import { buildHeuristicFinalAnalysis } from "@/lib/analysis/final-analysis";
import { appConfig, hasOpenAiKey } from "@/lib/config";
import { logger } from "@/lib/logger";
import { buildComparativeAnalysisUserPrompt, comparativeAnalysisSystemPrompt } from "@/lib/openai/prompt";
import {
  BrandProfile,
  FinalAnalysis,
  finalAnalysisSchema,
  IcpProfile,
  KeywordAnalysis,
  SerpSummary,
  WebsiteSummary
} from "@/types/analysis";

type ComparativeAnalysisInput = {
  ownSite: WebsiteSummary;
  competitors: WebsiteSummary[];
  keywordAnalysis: KeywordAnalysis;
  serpSummary: SerpSummary;
  brandProfiles: Record<string, BrandProfile>;
  icpProfiles: Record<string, IcpProfile>;
};

const openai = hasOpenAiKey
  ? new OpenAI({
      apiKey: appConfig.openAiApiKey,
      timeout: appConfig.openAiTimeoutMs
    })
  : null;

const buildAiPayload = (input: ComparativeAnalysisInput) => ({
  ownSite: {
    site: input.ownSite.site,
    normalizedDomain: input.ownSite.normalizedDomain,
    crawlMetadata: input.ownSite.crawlMetadata,
    aggregate: input.ownSite.aggregate,
    pages: input.ownSite.pages.slice(0, 20).map((page) => ({
      url: page.url,
      pageType: page.pageType,
      title: page.title,
      metaDescription: page.metaDescription,
      headings: page.headings.slice(0, 8),
      bodySummary: page.bodySummary,
      primaryCTAs: page.primaryCTAs,
      trustSignals: page.trustSignals,
      keyTopics: page.keyTopics,
      targetAudienceHints: page.targetAudienceHints,
      offerHints: page.offerHints,
      toneHints: page.toneHints
    })),
    brandProfile: input.brandProfiles[input.ownSite.normalizedDomain],
    icpProfile: input.icpProfiles[input.ownSite.normalizedDomain]
  },
  competitors: input.competitors.map((summary) => ({
    site: summary.site,
    normalizedDomain: summary.normalizedDomain,
    crawlMetadata: summary.crawlMetadata,
    aggregate: summary.aggregate,
    pages: summary.pages.slice(0, 15).map((page) => ({
      url: page.url,
      pageType: page.pageType,
      title: page.title,
      bodySummary: page.bodySummary,
      primaryCTAs: page.primaryCTAs,
      trustSignals: page.trustSignals,
      keyTopics: page.keyTopics,
      targetAudienceHints: page.targetAudienceHints
    })),
    brandProfile: input.brandProfiles[summary.normalizedDomain],
    icpProfile: input.icpProfiles[summary.normalizedDomain]
  })),
  keywordAnalysis: input.keywordAnalysis,
  serpSummary: input.serpSummary
});

const requestFinalAnalysis = async (payload: unknown): Promise<FinalAnalysis> => {
  if (!openai) {
    throw new Error("OpenAI client is not configured.");
  }

  const response = await openai.chat.completions.create({
    model: appConfig.openAiModel,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: comparativeAnalysisSystemPrompt },
      { role: "user", content: buildComparativeAnalysisUserPrompt(payload) }
    ]
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("OpenAI returned an empty response.");
  }

  return finalAnalysisSchema.parse(JSON.parse(content));
};

export const runComparativeAnalysis = async (input: ComparativeAnalysisInput): Promise<FinalAnalysis> => {
  const heuristicFallback = buildHeuristicFinalAnalysis({
    ...input,
    note: hasOpenAiKey
      ? "OpenAI analysis failed, so the result fell back to deterministic heuristics."
      : "OpenAI API key is missing, so this result uses deterministic heuristics only."
  });

  if (!hasOpenAiKey) {
    return heuristicFallback;
  }

  const payload = buildAiPayload(input);

  try {
    return await requestFinalAnalysis(payload);
  } catch (error) {
    logger.warn("OpenAI analysis failed on first attempt", {
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }

  try {
    return await requestFinalAnalysis(payload);
  } catch (error) {
    logger.error("OpenAI analysis failed on retry", {
      message: error instanceof Error ? error.message : "Unknown error"
    });
    return heuristicFallback;
  }
};

