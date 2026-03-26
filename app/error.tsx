"use client";

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="card empty-state">
      <h2>Der opstod en fejl</h2>
      <p>{error.message || "Noget gik galt under rendering af siden."}</p>
      <button type="button" className="primary-button" onClick={reset}>
        Prøv igen
      </button>
    </div>
  );
}

