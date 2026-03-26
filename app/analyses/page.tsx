import { HistoryTable } from "@/components/history-table";
import { listAnalyses } from "@/lib/db/analysis-repository";

export const dynamic = "force-dynamic";

export default async function AnalysesPage() {
  const analyses = await listAnalyses();

  return (
    <div className="stack gap-lg">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Historik</p>
          <h1>Tidligere analyser</h1>
          <p className="muted">Alle runs gemmes i SQLite sammen med domænesnapshots og det endelige resultat.</p>
        </div>
      </section>
      <HistoryTable
        analyses={analyses.map((analysis) => ({
          id: analysis.id,
          createdAt: analysis.createdAt.toISOString(),
          analysisName: analysis.analysisName,
          ownSite: analysis.ownSite,
          crawlMode: analysis.crawlMode,
          competitorCount: Array.isArray(analysis.competitorSites) ? analysis.competitorSites.length : 0,
          status: analysis.status,
          summary: analysis.analysisResult?.executiveSummary ?? null
        }))}
      />
    </div>
  );
}

