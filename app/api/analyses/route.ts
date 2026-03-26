import { NextResponse } from "next/server";

import { listAnalyses } from "@/lib/db/analysis-repository";

export async function GET() {
  const analyses = await listAnalyses();

  return NextResponse.json({
    analyses: analyses.map((analysis) => ({
      id: analysis.id,
      createdAt: analysis.createdAt,
      updatedAt: analysis.updatedAt,
      analysisName: analysis.analysisName,
      ownSite: analysis.ownSite,
      competitorSites: analysis.competitorSites,
      crawlMode: analysis.crawlMode,
      status: analysis.status,
      competitorCount: Array.isArray(analysis.competitorSites) ? analysis.competitorSites.length : 0,
      summary: analysis.analysisResult?.executiveSummary ?? null
    }))
  });
}

