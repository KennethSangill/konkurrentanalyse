import { AnalysisForm } from "@/components/analysis-form";

export default function NewAnalysisPage() {
  return (
    <div className="stack gap-lg">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">MVP+</p>
          <h1>Website intelligence til positioning og content gaps</h1>
          <p className="muted max-copy">
            Indtast din egen side og et valgfrit antal konkurrenter. Appen crawler relevante sider, udtrækker signaler,
            estimerer brand/ICP og samler det hele i en handlingsorienteret analyse.
          </p>
        </div>
      </section>
      <AnalysisForm />
    </div>
  );
}

