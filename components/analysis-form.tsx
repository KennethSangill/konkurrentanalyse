"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type FormState = {
  ownSite: string;
  competitorSites: string[];
  analysisName: string;
  marketContext: string;
  crawlMode: "light" | "standard";
};

const initialState: FormState = {
  ownSite: "",
  competitorSites: [""],
  analysisName: "",
  marketContext: "",
  crawlMode: "standard"
};

export function AnalysisForm() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialState);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const competitorCount = useMemo(
    () => form.competitorSites.map((site) => site.trim()).filter(Boolean).length,
    [form.competitorSites]
  );

  const updateCompetitor = (index: number, value: string) => {
    setForm((current) => ({
      ...current,
      competitorSites: current.competitorSites.map((site, currentIndex) =>
        currentIndex === index ? value : site
      )
    }));
  };

  const addCompetitor = () => {
    setForm((current) => ({
      ...current,
      competitorSites: [...current.competitorSites, ""]
    }));
  };

  const removeCompetitor = (index: number) => {
    setForm((current) => ({
      ...current,
      competitorSites:
        current.competitorSites.length === 1
          ? [""]
          : current.competitorSites.filter((_, currentIndex) => currentIndex !== index)
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          ownSite: form.ownSite,
          competitorSites: form.competitorSites.filter((site) => site.trim().length > 0),
          analysisName: form.analysisName || undefined,
          marketContext: form.marketContext || undefined,
          crawlMode: form.crawlMode
        })
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Analysen kunne ikke startes.");
        return;
      }

      router.push(`/analyses/${data.analysisId}`);
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Uventet fejl under analyse.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="card form-card" onSubmit={handleSubmit}>
      <div className="form-header">
        <div>
          <p className="eyebrow">Ny analyse</p>
          <h1>Byg en sammenlignende websiteanalyse</h1>
        </div>
        <div className="stat-pill">{competitorCount} konkurrenter udfyldt</div>
      </div>

      <div className="field-grid">
        <label className="field span-2">
          <span>Egen hjemmeside</span>
          <input
            required
            type="url"
            placeholder="https://din-side.dk"
            value={form.ownSite}
            onChange={(event) => setForm((current) => ({ ...current, ownSite: event.target.value }))}
          />
        </label>

        <label className="field">
          <span>Analyse-navn</span>
          <input
            type="text"
            placeholder="Q2 messaging benchmark"
            value={form.analysisName}
            onChange={(event) => setForm((current) => ({ ...current, analysisName: event.target.value }))}
          />
        </label>

        <label className="field">
          <span>Crawl mode</span>
          <select
            value={form.crawlMode}
            onChange={(event) =>
              setForm((current) => ({ ...current, crawlMode: event.target.value as FormState["crawlMode"] }))
            }
          >
            <option value="standard">Standard</option>
            <option value="light">Light</option>
          </select>
        </label>

        <label className="field span-2">
          <span>Market context</span>
          <textarea
            rows={3}
            placeholder="Kort note om kategori, segment eller strategi."
            value={form.marketContext}
            onChange={(event) => setForm((current) => ({ ...current, marketContext: event.target.value }))}
          />
        </label>
      </div>

      <div className="stack gap-md">
        <div className="row between">
          <div>
            <p className="section-title">Konkurrenter</p>
            <p className="muted">Op til 10 domaener i forste version.</p>
          </div>
          <button type="button" className="ghost-button" onClick={addCompetitor}>
            Tilfoej konkurrent
          </button>
        </div>

        {form.competitorSites.map((site, index) => (
          <div key={`competitor-${index}`} className="row gap-sm">
            <input
              className="flex-input"
              type="url"
              placeholder={`https://konkurrent-${index + 1}.dk`}
              value={site}
              onChange={(event) => updateCompetitor(index, event.target.value)}
            />
            <button type="button" className="ghost-button" onClick={() => removeCompetitor(index)}>
              Fjern
            </button>
          </div>
        ))}
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="row between align-end">
        <p className="muted">
          Analysen udleder selv keyword- og emnesignaler fra indholdet og bruger OpenAI, hvis API-noglen er sat.
        </p>
        <button
          type="submit"
          className="primary-button"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          data-loading={isSubmitting ? "true" : "false"}
        >
          <span className="button-content">
            {isSubmitting ? <span className="button-spinner" aria-hidden="true" /> : null}
            <span>{isSubmitting ? "Analyserer..." : "Analyze"}</span>
          </span>
        </button>
      </div>
    </form>
  );
}
