import { AnalysisStatus, DomainRole } from "@prisma/client";

import { inferBrandProfile } from "@/lib/analysis/brand";
import { validateAnalysisInput } from "@/lib/analysis/input";
import { inferIcpProfile } from "@/lib/analysis/icp";
import { buildKeywordAnalysis } from "@/lib/analysis/keywords";
import { crawlWebsite } from "@/lib/crawler/website-crawler";
import {
  createAnalysisRun,
  storeAnalysisResult,
  storeWebsiteSummary,
  updateAnalysisStatus
} from "@/lib/db/analysis-repository";
import { logger } from "@/lib/logger";
import { runComparativeAnalysis } from "@/lib/openai/analysis-service";
import { getSerpProvider } from "@/lib/serp";
import { AnalysisInput, FinalAnalysis, WebsiteSummary } from "@/types/analysis";

export type ExecuteAnalysisResult = {
  analysisId: string;
  input: AnalysisInput;
  ownSiteSummary: WebsiteSummary;
  competitorSummaries: WebsiteSummary[];
  result: FinalAnalysis;
};

const determineFinalStatus = (ownSiteSummary: WebsiteSummary, competitorSummaries: WebsiteSummary[]) => {
  if (
    ownSiteSummary.crawlMetadata.failedPages > 0 ||
    competitorSummaries.some((summary) => summary.crawlMetadata.failedPages > 0)
  ) {
    return AnalysisStatus.PARTIAL;
  }

  return AnalysisStatus.COMPLETED;
};

export const executeAnalysis = async (payload: unknown): Promise<ExecuteAnalysisResult> => {
  const input = validateAnalysisInput(payload);
  const analysisRun = await createAnalysisRun(input);

  try {
    await updateAnalysisStatus(analysisRun.id, AnalysisStatus.RUNNING);

    const ownSiteSummary = await crawlWebsite(input.ownSite, input.crawlMode);
    await storeWebsiteSummary(analysisRun.id, DomainRole.OWN, ownSiteSummary);

    const competitorSummaries: WebsiteSummary[] = [];
    for (const competitorSite of input.competitorSites) {
      const summary = await crawlWebsite(competitorSite, input.crawlMode);
      competitorSummaries.push(summary);
      await storeWebsiteSummary(analysisRun.id, DomainRole.COMPETITOR, summary);
    }

    const allSummaries = [ownSiteSummary, ...competitorSummaries];
    const brandProfiles = Object.fromEntries(
      allSummaries.map((summary) => [summary.normalizedDomain, inferBrandProfile(summary)])
    );
    const icpProfiles = Object.fromEntries(
      allSummaries.map((summary) => [summary.normalizedDomain, inferIcpProfile(summary)])
    );
    const serpSummary = await getSerpProvider().compareKeywords({
      ownSite: ownSiteSummary,
      competitors: competitorSummaries,
      seedKeywords: input.seedKeywords
    });
    const keywordAnalysis = buildKeywordAnalysis(ownSiteSummary, competitorSummaries, serpSummary);
    const result = await runComparativeAnalysis({
      ownSite: ownSiteSummary,
      competitors: competitorSummaries,
      keywordAnalysis,
      serpSummary,
      brandProfiles,
      icpProfiles
    });

    await storeAnalysisResult(analysisRun.id, result);
    await updateAnalysisStatus(analysisRun.id, determineFinalStatus(ownSiteSummary, competitorSummaries));

    logger.info("Analysis completed", {
      analysisRunId: analysisRun.id,
      competitors: competitorSummaries.length
    });

    return {
      analysisId: analysisRun.id,
      input,
      ownSiteSummary,
      competitorSummaries,
      result
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown analysis error";
    await updateAnalysisStatus(analysisRun.id, AnalysisStatus.FAILED, message);
    logger.error("Analysis execution failed", {
      analysisRunId: analysisRun.id,
      message
    });
    throw error;
  }
};

