import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export function MetricCard({ label, value, note, icon: Icon, growth }) {
  const positive = growth >= 0;
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-sm font-medium text-muted">{label}</p><p className="mt-3 text-[26px] font-bold tracking-tight text-ink">{value}</p></div>
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon size={20} /></span>
      </div>
      {growth !== undefined ? <p className={`mt-4 flex items-center gap-1 text-xs font-semibold ${positive ? "text-emerald-600" : "text-rose-600"}`}>{positive ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}{Math.abs(growth)}% <span className="font-normal text-muted">vs previous 30 days</span></p> : <p className="mt-4 text-xs text-muted">{note}</p>}
    </article>
  );
}
