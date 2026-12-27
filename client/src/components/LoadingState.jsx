export function LoadingState({ label = "Loading data…" }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-muted">{label}</div>;
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
      <p>{message}</p>
      {onRetry && <button className="mt-3 font-semibold underline" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <p className="font-semibold text-ink">{title}</p>
      <p className="mt-2 text-sm text-muted">{description}</p>
    </div>
  );
}
