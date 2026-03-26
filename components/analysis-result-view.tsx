import Link from "next/link";

import { StatusBadge } from "@/components/status-badge";
import { StoredAnalysis } from "@/types/analysis";

const renderList = (items: string[]) =>
  items.length ? (
    <ul className="bullet-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  ) : (
    <p className="muted">Ingen tydelige signaler i den nuværende analyse.</p>
  );

export function AnalysisResultView({ analysis }: { analysis: StoredAnalysis }) {
  const ownHostname = new URL(
    analysis.ownSite.startsWith("http") ? analysis.ownSite : `https://${analysis.ownSite}`
  ).hostname.replace(/^www\./, "");
  const ownDomain = analysis.domains.find((domain) => domain.normalizedDomain === ownHostname);
  const competitors = analysis.result?.competitors ?? [];

  return (
    <div className="stack gap-lg">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Analyse-resultat</p>
          <h1>{analysis.analysisName ?? "Unavngiven analyse"}</h1>
          <p className="muted">
            {analysis.ownSite} mod {analysis.competitorSites.length} konkurrenter
          </p>
        </div>
        <div className="row gap-sm align-center">
          <StatusBadge status={analysis.status} />
          <Link href="/analyses" className="ghost-button">
            Til historik
          </Link>
        </div>
      </section>

      {analysis.errorMessage ? <div className="error-box">{analysis.errorMessage}</div> : null}

      {!analysis.result ? (
        <div className="card empty-state">
          <h2>Analyse-resultatet er ikke klar</h2>
          <p>Jobbet er gemt, men der er endnu ikke et komplet output i databasen.</p>
        </div>
      ) : (
        <>
          <section className="card">
            <p className="section-title">Executive summary</p>
            <p className="lead">{analysis.result.executiveSummary}</p>
          </section>

          <section className="grid cols-2">
            <div className="card">
              <p className="section-title">Positioning snapshot</p>
              <p className="muted">Tone: {analysis.result.ownSitePositioning.toneOfVoice}</p>
              {renderList(analysis.result.ownSitePositioning.strengths)}
              <p className="section-title small">Weaknesses</p>
              {renderList(analysis.result.ownSitePositioning.weaknesses)}
            </div>
            <div className="card">
              <p className="section-title">Quick wins</p>
              {renderList(analysis.result.quickWins)}
              <p className="section-title small">Risks</p>
              {renderList(analysis.result.risks)}
            </div>
          </section>

          <section className="grid cols-3">
            {competitors.map((competitor) => (
              <article className="card" key={competitor.site}>
                <p className="section-title">{competitor.site}</p>
                <p className="muted">{competitor.toneOfVoice}</p>
                <p className="section-title small">Messages</p>
                {renderList(competitor.primaryMessages)}
                <p className="section-title small">Differentiation</p>
                {renderList(competitor.differentiation)}
              </article>
            ))}
          </section>

          <section className="grid cols-2">
            <div className="card">
              <p className="section-title">Keyword overlap</p>
              {renderList(analysis.result.keywordAnalysis.sharedKeywords)}
              <p className="section-title small">Own unique keywords</p>
              {renderList(analysis.result.keywordAnalysis.ownUniqueKeywords)}
            </div>
            <div className="card">
              <p className="section-title">Competitor-only keywords</p>
              {analysis.result.keywordAnalysis.competitorOnlyKeywords.length ? (
                <ul className="bullet-list">
                  {analysis.result.keywordAnalysis.competitorOnlyKeywords.map((item) => (
                    <li key={item.keyword}>
                      <strong>{item.keyword}</strong> ({item.estimatedImportance}) - {item.rationale}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Ingen tydelige competitor-only keywords i den nuværende analyse.</p>
              )}
            </div>
          </section>

          <section className="grid cols-2">
            <div className="card">
              <p className="section-title">Messaging gaps</p>
              {analysis.result.messagingGaps.length ? (
                <ul className="bullet-list">
                  {analysis.result.messagingGaps.map((gap) => (
                    <li key={gap.theme}>
                      <strong>{gap.theme}</strong> - {gap.recommendation}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Ingen åbenlyse messaging gaps fundet.</p>
              )}
            </div>
            <div className="card">
              <p className="section-title">Topic/content gaps</p>
              {analysis.result.contentGaps.length ? (
                <ul className="bullet-list">
                  {analysis.result.contentGaps.map((gap) => (
                    <li key={gap.topic}>
                      <strong>{gap.topic}</strong> - {gap.recommendation}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Ingen tydelige topic gaps fundet.</p>
              )}
            </div>
          </section>

          <section className="grid cols-2">
            <div className="card">
              <p className="section-title">SERP / SEO insights</p>
              <p>{analysis.result.serpSeoInsights.summary}</p>
              <p className="section-title small">Overlap keywords</p>
              {renderList(analysis.result.serpSeoInsights.overlapKeywords)}
              <p className="section-title small">Gap keywords</p>
              {renderList(analysis.result.serpSeoInsights.gapKeywords)}
            </div>
            <div className="card">
              <p className="section-title">Brand + ICP insights</p>
              <p className="section-title small">Brand archetypes</p>
              {renderList(analysis.result.brandArchetypeInsights)}
              <p className="section-title small">ICP</p>
              {renderList(analysis.result.icpInsights)}
            </div>
          </section>

          <section className="grid cols-2">
            <div className="card">
              <p className="section-title">Confidence notes</p>
              {renderList(analysis.result.confidenceNotes)}
            </div>
            <div className="card">
              <p className="section-title">Analyserede sider</p>
              <ul className="bullet-list">
                {analysis.domains.flatMap((domain) =>
                  domain.pages.map((page) => (
                    <li key={page.url}>
                      <strong>{domain.normalizedDomain}</strong> - {page.pageType} - {page.url}
                    </li>
                  ))
                )}
              </ul>
            </div>
          </section>

          <section className="card">
            <p className="section-title">JSON view</p>
            <pre className="json-block">{JSON.stringify(analysis.result, null, 2)}</pre>
          </section>
        </>
      )}

      {ownDomain ? (
        <section className="card">
          <p className="section-title">Own domain crawl metadata</p>
          <p className="muted">
            Fetched {ownDomain.crawlMetadata.fetchedPages} / {ownDomain.crawlMetadata.requestedPages} pages in{" "}
            {ownDomain.crawlMetadata.durationMs} ms
          </p>
        </section>
      ) : null}
    </div>
  );
}
