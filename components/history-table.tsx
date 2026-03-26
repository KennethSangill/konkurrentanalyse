import Link from "next/link";

import { StatusBadge } from "@/components/status-badge";

type HistoryItem = {
  id: string;
  createdAt: string;
  analysisName: string | null;
  ownSite: string;
  crawlMode: string;
  competitorCount: number;
  status: string;
  summary: string | null;
};

export function HistoryTable({ analyses }: { analyses: HistoryItem[] }) {
  if (analyses.length === 0) {
    return (
      <div className="card empty-state">
        <h2>Ingen analyser endnu</h2>
        <p>Start med at oprette din første analyse for at få historik og snapshots i databasen.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="table-wrap">
        <table className="history-table">
          <thead>
            <tr>
              <th>Dato</th>
              <th>Navn</th>
              <th>Own site</th>
              <th>Konkurrenter</th>
              <th>Mode</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {analyses.map((analysis) => (
              <tr key={analysis.id}>
                <td>{new Intl.DateTimeFormat("da-DK", { dateStyle: "medium", timeStyle: "short" }).format(new Date(analysis.createdAt))}</td>
                <td>
                  <strong>{analysis.analysisName ?? "Unavngiven analyse"}</strong>
                  <div className="table-subline">{analysis.summary ?? "Ingen summary gemt endnu."}</div>
                </td>
                <td>{analysis.ownSite}</td>
                <td>{analysis.competitorCount}</td>
                <td>{analysis.crawlMode}</td>
                <td>
                  <StatusBadge status={analysis.status} />
                </td>
                <td>
                  <Link href={`/analyses/${analysis.id}`}>Åbn</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

