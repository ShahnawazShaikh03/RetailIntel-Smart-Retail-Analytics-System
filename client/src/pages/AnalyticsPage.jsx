import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BrainCircuit, ChartNoAxesCombined } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "../components/LoadingState";
import { PageHeader } from "../components/PageHeader";
import { api, getErrorMessage } from "../services/api";
import { currency, number } from "../utils/format";

const periods = ["daily", "weekly", "monthly", "yearly"];
const colors = ["#3478f6", "#14b8a6", "#8b5cf6", "#f59e0b", "#f16a7b", "#64748b"];

export function AnalyticsPage() {
  const [period, setPeriod] = useState("monthly");
  const [data, setData] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [error, setError] = useState("");
  const [forecastError, setForecastError] = useState("");
  const [loading, setLoading] = useState(true);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError("");
    api.get("/analytics/sales", { params: { period } })
      .then(({ data: result }) => setData(result))
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [period, reloadKey]);

  async function loadForecast() {
    setForecastLoading(true);
    setForecastError("");
    try {
      const { data: result } = await api.get("/analytics/forecast");
      setForecast(result);
    } catch (requestError) {
      setForecastError(getErrorMessage(requestError));
    } finally {
      setForecastLoading(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Performance" title="Sales analytics" description="Understand when customers buy, which products move, and where revenue comes from." action={<label className="flex items-center gap-2 text-sm text-muted">Group by<select className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-medium capitalize text-ink outline-none focus:border-brand-500" value={period} onChange={(e) => setPeriod(e.target.value)}>{periods.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>} />
      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} /> : !data?.trend.length ? <EmptyState title="No sales to analyze" description="Upload your sales history to explore time trends, products, and categories." /> : (
        <>
          <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
              <div className="mb-5 flex items-center gap-3"><span className="rounded-lg bg-brand-50 p-2 text-brand-600"><ChartNoAxesCombined size={18} /></span><div><h2 className="font-semibold">Revenue and units</h2><p className="text-xs text-muted">Grouped {period}</p></div></div>
              <div className="h-[330px]"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={data.trend}><CartesianGrid stroke="#eef1f6" vertical={false} /><XAxis dataKey="period" tick={{ fill: "#8290a5", fontSize: 10 }} tickLine={false} axisLine={false} /><YAxis yAxisId="left" tickFormatter={(v) => `₹${number(v)}`} width={75} tick={{ fill: "#8290a5", fontSize: 10 }} tickLine={false} axisLine={false} /><YAxis yAxisId="right" orientation="right" tick={{ fill: "#8290a5", fontSize: 10 }} tickLine={false} axisLine={false} /><Tooltip formatter={(value, name) => [name === "Revenue" ? currency(value) : number(value), name]} /><Legend /><Bar yAxisId="left" dataKey="revenue" name="Revenue" fill="#3478f6" radius={[5, 5, 0, 0]} /><Line yAxisId="right" dataKey="units" name="Units sold" stroke="#14b8a6" strokeWidth={2.5} dot={false} /></ComposedChart></ResponsiveContainer></div>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
              <h2 className="font-semibold">Sales by category</h2><p className="mt-1 text-xs text-muted">Revenue share across categories</p>
              {data.categories.length ? <div className="h-[300px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.categories} dataKey="revenue" nameKey="category" innerRadius={66} outerRadius={102} paddingAngle={3}>{data.categories.map((row, i) => <Cell key={row.category} fill={colors[i % colors.length]} />)}</Pie><Tooltip formatter={(v) => currency(v)} /><Legend /></PieChart></ResponsiveContainer></div> : <p className="py-20 text-center text-sm text-muted">Category data isn’t available.</p>}
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6 xl:col-span-2">
              <h2 className="font-semibold">Product performance</h2><p className="mt-1 text-xs text-muted">Highest revenue products in the selected data</p>
              <div className="mt-5 h-[340px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.products.slice(0, 10)} layout="vertical" margin={{ left: 18 }}><CartesianGrid stroke="#eef1f6" horizontal={false} /><XAxis type="number" tickFormatter={(v) => `₹${number(v)}`} tickLine={false} axisLine={false} tick={{ fill: "#8290a5", fontSize: 10 }} /><YAxis type="category" dataKey="product" width={115} tickLine={false} axisLine={false} tick={{ fill: "#526078", fontSize: 11 }} /><Tooltip formatter={(v) => currency(v)} /><Bar dataKey="revenue" name="Revenue" fill="#8b5cf6" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div>
            </article>
          </section>
          <section className="mt-6 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-start gap-3"><span className="rounded-xl bg-white p-2.5 text-indigo-600 shadow-sm"><BrainCircuit size={20} /></span><div><h2 className="font-semibold">Sales forecast</h2><p className="mt-1 max-w-xl text-xs leading-5 text-muted">Estimate daily sales for the next 30 days with a linear regression baseline. Results require at least two unique sales dates.</p></div></div><button onClick={loadForecast} disabled={forecastLoading} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{forecastLoading ? "Forecasting…" : "Generate forecast"}</button></div>
            {forecastError && <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{forecastError}. Sales analytics remain available.</p>}
            {forecast && <div className="mt-6 grid gap-5 lg:grid-cols-[1.5fr_1fr]"><div className="h-[240px] rounded-xl bg-white p-3"><ResponsiveContainer width="100%" height="100%"><LineChart data={forecast.forecast}><CartesianGrid stroke="#eef1f6" vertical={false} /><XAxis dataKey="date" tickFormatter={(date) => date.slice(5)} tick={{ fontSize: 10, fill: "#8290a5" }} tickLine={false} axisLine={false} /><YAxis tickFormatter={(v) => `₹${number(v)}`} tick={{ fontSize: 10, fill: "#8290a5" }} tickLine={false} axisLine={false} width={72} /><Tooltip formatter={(v) => currency(v)} /><Line dataKey="sales" name="Predicted sales" stroke="#6366f1" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer></div><div className="flex flex-wrap content-center gap-3">{Object.entries(forecast.metrics || {}).map(([key, value]) => <div key={key} className="min-w-[110px] rounded-xl bg-white px-4 py-3"><p className="text-xs uppercase text-muted">{key}</p><p className="mt-1 font-bold">{value === null ? "—" : number(value)}</p></div>)}</div></div>}
          </section>
        </>
      )}
    </>
  );
}
