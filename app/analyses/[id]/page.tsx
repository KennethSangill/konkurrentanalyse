import { notFound } from "next/navigation";

import { AnalysisResultView } from "@/components/analysis-result-view";
import { getAnalysisById } from "@/lib/db/analysis-repository";

export const dynamic = "force-dynamic";

export default async function AnalysisDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const analysis = await getAnalysisById(id);

  if (!analysis) {
    notFound();
  }

  return <AnalysisResultView analysis={analysis} />;
}

