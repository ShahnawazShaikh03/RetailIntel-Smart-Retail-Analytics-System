import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileSpreadsheet, UploadCloud } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "../components/LoadingState";
import { PageHeader } from "../components/PageHeader";
import { useAnalyticsRefresh } from "../context/AnalyticsRefreshContext";
import { api, getErrorMessage } from "../services/api";

export function ImportsPage() {
  const [file, setFile] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const { refreshAnalytics } = useAnalyticsRefresh();

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/uploads");
      setUploads(data.uploads);
      setError("");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function submit(event) {
    event.preventDefault();
    if (!file) return;
    setUploading(true);
    setError("");
    setReport(null);
    const body = new FormData();
    body.append("file", file);
    try {
      const { data } = await api.post("/uploads", body);
      setReport(data);
      setFile(null);
      event.target.reset();
      refreshAnalytics();
      await load();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      const details = requestError.response?.data?.details;
      if (Array.isArray(details)) {
        setReport({ status: "failed", errors: details.map((message) => ({ message })) });
      } else if (details && typeof details === "object") {
        const detailMessage = details.missing
          ? `Required fields: ${details.missing.join(", ")}. Detected columns: ${(details.availableColumns || []).join(", ")}`
          : JSON.stringify(details);
        setReport({ status: "failed", errors: [{ message: detailMessage }] });
      }
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Data management" title="Sales imports" description="Bring in historical transactions from your existing spreadsheet. We validate rows and safely skip duplicate files or records." />
      {error && <div className="mb-5"><ErrorState message={error} onRetry={load} /></div>}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-7">
          <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-brand-50 p-2.5 text-brand-600"><UploadCloud size={20} /></span><div><h2 className="font-semibold">Upload a sales CSV</h2><p className="mt-1 text-xs text-muted">CSV format · up to 5 MB</p></div></div>
          <div className="mb-5 rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">CSV columns</p><p className="mt-2 text-xs leading-6 text-muted">Required: Date, Product, Units Sold, and either Price or Revenue. Category and Stock are optional. Common aliases such as Sale Date, Item, Qty, Unit Price, and Total Revenue are recognized.<br />Dates: YYYY-MM-DD or MM/DD/YYYY. Revenue is calculated from units × price when absent.</p></div>
          <form onSubmit={submit}>
            <label className="flex min-h-[150px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white px-4 text-center transition hover:border-brand-400 hover:bg-brand-50/30"><FileSpreadsheet size={25} className="text-brand-500" /><span className="mt-3 text-sm font-semibold text-ink">{file?.name || "Choose a CSV file"}</span><span className="mt-1 text-xs text-muted">Select from your device</span><input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
            <button type="submit" disabled={!file || uploading} className="mt-4 w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">{uploading ? "Validating and importing…" : "Import transactions"}</button>
          </form>
          {report && <div className={`mt-5 rounded-xl border p-4 text-sm ${report.status === "failed" ? "border-rose-200 bg-rose-50" : "border-emerald-200 bg-emerald-50"}`}><p className={`flex items-center gap-2 font-semibold ${report.status === "failed" ? "text-rose-800" : "text-emerald-800"}`}><CheckCircle2 size={17} /> {report.status === "failed" ? "Import failed validation" : "Import report"}</p><p className="mt-2 text-slate-700">{report.importedRows ?? 0} rows imported · {report.duplicateRows ?? 0} duplicates skipped</p>{report.mappedColumns && <p className="mt-2 text-xs text-slate-500">Detected columns: {Object.values(report.mappedColumns).join(", ")}</p>}{report.warnings?.length > 0 && <ul className="mt-3 max-h-32 list-inside list-disc space-y-1 overflow-auto text-xs text-amber-800">{report.warnings.map((row, index) => <li key={`warning-${row.row}-${index}`}>{row.row ? `Row ${row.row}: ` : ""}{row.message}</li>)}</ul>}{report.errors?.length > 0 && <ul className="mt-3 max-h-40 list-inside list-disc space-y-1 overflow-auto text-xs text-rose-800">{report.errors.map((row, index) => <li key={`${row.row}-${index}`}>{row.row ? `Row ${row.row}: ` : ""}{row.message}</li>)}</ul>}</div>}
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
          <div className="mb-5"><h2 className="font-semibold">Upload history</h2><p className="mt-1 text-xs text-muted">Your latest import activity</p></div>
          {loading ? <LoadingState /> : !uploads.length ? <EmptyState title="No uploads yet" description="Completed import reports will appear here." /> : <div className="space-y-3">{uploads.map((item) => <article key={item._id} className="rounded-xl border border-slate-100 p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{item.filename}</p><p className="mt-1 text-xs text-muted">{new Date(item.createdAt).toLocaleString()}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${item.status === "completed" ? "bg-emerald-50 text-emerald-700" : item.status === "failed" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{item.status.replaceAll("_", " ")}</span></div><p className="mt-3 text-xs text-slate-500">{item.importedRows} imported · {item.duplicateRows} duplicates · {item.totalRows} rows</p></article>)}</div>}
        </section>
      </div>
    </>
  );
}
