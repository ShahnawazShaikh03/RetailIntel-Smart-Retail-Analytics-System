import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, BrainCircuit, IndianRupee, PackageCheck, ShoppingBag, Sparkles, TrendingUp } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState, ErrorState, LoadingState } from "../components/LoadingState";
import { MetricCard } from "../components/MetricCard";
import { PageHeader } from "../components/PageHeader";
import { AnalyticsCharts } from "../charts/AnalyticsCharts";
import { useAnalyticsRefresh } from "../context/AnalyticsRefreshContext";
import { api, getErrorMessage } from "../services/api";
import { currency, number } from "../utils/format";

export function DashboardPage() {
  const { revision } = useAnalyticsRefresh();
  const [data, setData] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [error, setError] = useState("");
  const [forecastError, setForecastError] = useState("");
  const [loading, setLoading] = useState(true);
  const [forecastLoading, setForecastLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dashboardResponse, insightsResponse] = await Promise.all([
        api.get("/analytics/overview"),
        api.get("/analytics/insights")
      ]);
      setData({ ...dashboardResponse.data, insights: insightsResponse.data });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load, revision]);

  async function generateForecast() {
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
      <PageHeader eyebrow="Business overview" title="Good business starts with clarity." description="A live view of sales performance, customer demand, and the stock that needs attention." />
      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={load} /> : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard label="Total revenue" value={currency(data.metrics.totalRevenue)} icon={IndianRupee} note="Across all imported transactions" />
            <MetricCard label="Units sold" value={number(data.metrics.totalSales)} icon={Activity} note="Total quantity sold" />
            <MetricCard label="Orders" value={number(data.metrics.totalOrders)} icon={ShoppingBag} note="Imported sales records" />
            <MetricCard label="Avg. order value" value={currency(data.metrics.averageOrderValue)} icon={PackageCheck} note="Revenue divided by orders" />
            <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
              <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-muted">Revenue growth</p><p className="mt-3 text-[26px] font-bold tracking-tight text-ink">{data.metrics.revenueGrowth === null ? "—" : `${data.metrics.revenueGrowth}%`}</p></div><span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><TrendingUp size={20} /></span></div>
              <p className={`mt-4 flex items-center gap-1 text-xs font-semibold ${data.metrics.revenueGrowth === null ? "text-muted" : data.metrics.revenueGrowth >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{data.metrics.revenueGrowth === null ? "Not enough prior data" : <>{data.metrics.revenueGrowth >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}{Math.abs(data.metrics.revenueGrowth)}% <span className="font-normal text-muted">vs previous 30 days</span></>}</p>
            </article>
          </section>
          <section className="mt-6 grid gap-6">
            <AnalyticsCharts overview={data} />
            {!data.metrics.totalOrders && <EmptyState title="Your dashboard is ready" description="Upload sales data to populate sales and revenue charts. Inventory charts appear when stock data is available." />}
              <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card xl:col-span-2">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6"><div><h2 className="font-semibold text-ink">Recent transactions</h2><p className="mt-1 text-xs text-muted">Most recent activity in your account</p></div><span className="text-xs font-medium text-slate-400">Latest 8</span></div>
                {!data.recentTransactions.length ? <div className="p-6"><EmptyState title="Nothing to show yet" description="Your imported sales will appear here." /></div> : <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50/70 text-xs uppercase tracking-wide text-slate-400"><tr><th className="px-6 py-3 font-semibold">Product</th><th className="px-6 py-3 font-semibold">Date</th><th className="px-6 py-3 font-semibold">Units</th><th className="px-6 py-3 text-right font-semibold">Revenue</th></tr></thead><tbody className="divide-y divide-slate-100">{data.recentTransactions.map((sale) => <tr key={sale._id}><td className="px-6 py-4 font-medium">{sale.productName}</td><td className="px-6 py-4 text-muted">{new Date(sale.soldAt).toLocaleDateString()}</td><td className="px-6 py-4 text-muted">{number(sale.quantity)}</td><td className="px-6 py-4 text-right font-semibold">{currency(sale.revenue)}</td></tr>)}</tbody></table></div>}
              </article>
              <aside className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 xl:col-span-2 sm:p-6">
                <div className="flex items-start gap-3"><span className="rounded-lg bg-white p-2 text-amber-600"><PackageCheck size={18} /></span><div><h2 className="font-semibold text-ink">Stock watch</h2><p className="mt-1 text-xs text-muted">Products at or below their reorder threshold</p></div></div>
                {data.lowStockProducts.length ? <div className="mt-4 flex flex-wrap gap-2">{data.lowStockProducts.map((product) => <span key={product._id} className="rounded-full border border-amber-200 bg-white px-3 py-1.5 text-xs font-medium text-amber-800">{product.name} · {product.stock} left</span>)}</div> : <p className="mt-4 text-sm text-muted">No low-stock products. Your shelves look covered.</p>}
              </aside>
              <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card xl:col-span-2 sm:p-6">
                <div className="mb-4 flex items-center gap-3"><span className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><Sparkles size={18} /></span><div><h2 className="font-semibold">Business insights</h2><p className="text-xs text-muted">Signals found in your sales and inventory</p></div></div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Best seller</p><p className="mt-1 truncate text-sm font-semibold">{data.insights.bestSellingProduct?._id || "Not enough data"}</p></div>
                  <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Slowest seller</p><p className="mt-1 truncate text-sm font-semibold">{data.insights.leastSellingProduct?._id || "Not enough data"}</p></div>
                  <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Top category</p><p className="mt-1 truncate text-sm font-semibold">{data.insights.highestRevenueCategory?._id || "No category yet"}</p></div>
                  <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Revenue change</p><p className="mt-1 text-sm font-semibold">{data.insights.revenueChangePercent === null ? "Not enough history" : `${data.insights.revenueChangePercent}% across first and latest months`}</p></div>
                </div>
              </article>
              <article className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-white p-5 shadow-card xl:col-span-2 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-start gap-3"><span className="rounded-xl bg-white p-2.5 text-indigo-600 shadow-sm"><BrainCircuit size={20} /></span><div><h2 className="font-semibold">Predicted daily sales</h2><p className="mt-1 text-xs text-muted">30-day linear-regression baseline · evaluation metrics included</p></div></div><button onClick={generateForecast} disabled={forecastLoading} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{forecastLoading ? "Forecasting…" : forecast ? "Refresh forecast" : "Generate forecast"}</button></div>
                {forecastError && <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{forecastError}. Other dashboard features are still available.</p>}
                {forecast && <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_1fr]"><div className="h-[210px] rounded-xl bg-white p-3"><ResponsiveContainer width="100%" height="100%"><LineChart data={forecast.forecast}><CartesianGrid stroke="#eef1f6" vertical={false} /><XAxis dataKey="date" tickFormatter={(value) => value.slice(5)} tick={{ fill: "#8290a5", fontSize: 10 }} tickLine={false} axisLine={false} /><YAxis tickFormatter={(value) => `₹${number(value)}`} width={68} tick={{ fill: "#8290a5", fontSize: 10 }} tickLine={false} axisLine={false} /><Tooltip formatter={(value) => [currency(value), "Predicted sales"]} /><Line type="monotone" dataKey="sales" stroke="#6366f1" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer></div><div className="flex flex-wrap content-center gap-3">{Object.entries(forecast.metrics || {}).map(([key, value]) => <div key={key} className="min-w-[100px] rounded-xl bg-white px-4 py-3"><p className="text-xs uppercase text-muted">{key}</p><p className="mt-1 font-bold">{value === null ? "—" : number(value)}</p></div>)}</div></div>}
              </article>
          </section>
        </>
      )}
    </>
  );
}
