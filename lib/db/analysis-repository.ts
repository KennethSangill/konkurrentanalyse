import { AnalysisStatus, DomainRole, Prisma } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import { FinalAnalysis, StoredAnalysis, WebsiteSummary } from "@/types/analysis";

const asJson = (value: unknown): Prisma.InputJsonValue => value as Prisma.InputJsonValue;

export const createAnalysisRun = async (input: {
  analysisName?: string;
  ownSite: string;
  competitorSites: string[];
  crawlMode: string;
  marketContext?: string;
  targetCountry?: string;
  targetLanguage?: string;
  seedKeywords?: string[];
}) =>
  prisma.analysisRun.create({
    data: {
      analysisName: input.analysisName,
      ownSite: input.ownSite,
      competitorSites: asJson(input.competitorSites),
      crawlMode: input.crawlMode,
      marketContext: input.marketContext,
      targetCountry: input.targetCountry,
      targetLanguage: input.targetLanguage,
      seedKeywords: asJson(input.seedKeywords ?? []),
      status: AnalysisStatus.PENDING
    }
  });

export const updateAnalysisStatus = async (
  id: string,
  status: AnalysisStatus,
  errorMessage?: string | null
) =>
  prisma.analysisRun.update({
    where: { id },
    data: {
      status,
      errorMessage: errorMessage ?? null
    }
  });

export const storeWebsiteSummary = async (analysisRunId: string, role: DomainRole, summary: WebsiteSummary) =>
  prisma.domainSnapshot.create({
    data: {
      analysisRunId,
      site: summary.site,
      domain: summary.normalizedDomain,
      role,
      crawlMode: summary.crawlMode,
      aggregateData: asJson(summary.aggregate),
      crawlMetadata: asJson(summary.crawlMetadata),
      pages: {
        create: summary.pages.map((page) => ({
          url: page.url,
          pageType: page.pageType,
          title: page.title,
          metaDescription: page.metaDescription,
          bodySummary: page.bodySummary,
          headings: asJson(page.headings),
          primaryCtas: asJson(page.primaryCTAs),
          trustSignals: asJson(page.trustSignals),
          keyTopics: asJson(page.keyTopics),
          targetAudienceHints: asJson(page.targetAudienceHints),
          offerHints: asJson(page.offerHints),
          toneHints: asJson(page.toneHints),
          internalLinks: asJson(page.internalLinks),
          externalLinks: asJson(page.externalLinks),
          structuralSignals: asJson(page.structuralSignals),
          crawlStatus: page.crawlStatus,
          extractionStatus: page.extractionStatus,
          errorMessage: page.errorMessage,
          metadata: asJson(page.metadata)
        }))
      }
    }
  });

export const storeAnalysisResult = async (analysisRunId: string, result: FinalAnalysis) =>
  prisma.analysisResult.create({
    data: {
      analysisRunId,
      rawJson: asJson(result),
      executiveSummary: result.executiveSummary,
      marketMessagingThemes: asJson(result.marketMessagingThemes),
      quickWins: asJson(result.quickWins),
      risks: asJson(result.risks),
      confidenceNotes: asJson(result.confidenceNotes)
    }
  });

export const listAnalyses = async () =>
  prisma.analysisRun.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      analysisResult: true,
      domainSnapshots: true
    }
  });

export const getAnalysisById = async (id: string): Promise<StoredAnalysis | null> => {
  const analysis = await prisma.analysisRun.findUnique({
    where: { id },
    include: {
      analysisResult: true,
      domainSnapshots: {
        include: {
          pages: true
        }
      }
    }
  });

  if (!analysis) {
    return null;
  }

  return {
    id: analysis.id,
    createdAt: analysis.createdAt.toISOString(),
    updatedAt: analysis.updatedAt.toISOString(),
    analysisName: analysis.analysisName,
    ownSite: analysis.ownSite,
    competitorSites: (analysis.competitorSites as string[]) ?? [],
    crawlMode: analysis.crawlMode as StoredAnalysis["crawlMode"],
    marketContext: analysis.marketContext,
    targetCountry: analysis.targetCountry,
    targetLanguage: analysis.targetLanguage,
    seedKeywords: (analysis.seedKeywords as string[]) ?? [],
    status: analysis.status,
    errorMessage: analysis.errorMessage,
    domains: analysis.domainSnapshots.map((domain) => ({
      site: domain.site,
      normalizedDomain: domain.domain,
      crawlMode: domain.crawlMode as StoredAnalysis["crawlMode"],
      aggregate: domain.aggregateData as WebsiteSummary["aggregate"],
      crawlMetadata: domain.crawlMetadata as WebsiteSummary["crawlMetadata"],
      pages: domain.pages.map((page) => ({
        url: page.url,
        pageType: page.pageType as WebsiteSummary["pages"][number]["pageType"],
        title: page.title ?? "",
        metaDescription: page.metaDescription ?? "",
        bodySummary: page.bodySummary ?? "",
        headings: (page.headings as string[]) ?? [],
        primaryCTAs: (page.primaryCtas as string[]) ?? [],
        trustSignals: (page.trustSignals as string[]) ?? [],
        keyTopics: (page.keyTopics as string[]) ?? [],
        targetAudienceHints: (page.targetAudienceHints as string[]) ?? [],
        offerHints: (page.offerHints as string[]) ?? [],
        toneHints: (page.toneHints as string[]) ?? [],
        internalLinks: (page.internalLinks as string[]) ?? [],
        externalLinks: (page.externalLinks as string[]) ?? [],
        structuralSignals: page.structuralSignals as WebsiteSummary["pages"][number]["structuralSignals"],
        crawlStatus: page.crawlStatus as "success" | "failed",
        extractionStatus: page.extractionStatus as "success" | "partial" | "failed",
        errorMessage: page.errorMessage,
        metadata: (page.metadata as Record<string, unknown>) ?? {}
      }))
    })),
    result: (analysis.analysisResult?.rawJson as FinalAnalysis | null) ?? null
  };
};

