import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { currency, number } from "../utils/format";

const categoryColors = ["#3478f6", "#14b8a6", "#8b5cf6", "#f59e0b", "#f16a7b", "#64748b"];

function ChartPanel({ title, description, children }) {
  return (
    <article className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
      <div className="mb-5">
        <h2 className="font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-xs text-muted">{description}</p>
      </div>
      {children}
    </article>
  );
}

function ChartEmpty({ message }) {
  return (
    <div className="grid h-[280px] place-items-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 text-center text-sm text-muted">
      {message}
    </div>
  );
}

const axisStyle = { fill: "#8290a5", fontSize: 10 };
const tooltipStyle = { borderRadius: 12, border: "1px solid #e8edf5" };

export function AnalyticsCharts({ overview }) {
  const dailySales = overview.dailySales || [];
  const monthlySales = overview.monthlySales || [];
  const productSales = overview.productSales || [];
  const categoryRevenue = overview.categoryRevenue || [];
  const inventory = overview.inventory || [];
  const topProducts = overview.topProducts || [];
  const categoriesUnavailable = categoryRevenue.length > 0 &&
    categoryRevenue.every((item) => item.category === "Uncategorized");

  return (
    <section className="grid gap-6 xl:grid-cols-2 2xl:grid-cols-3">
      <ChartPanel title="Sales trend" description="Daily units sold from imported sales records">
        {dailySales.length < 2 ? <ChartEmpty message="At least two sales dates are needed to show a daily trend." /> : (
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailySales}>
                <CartesianGrid stroke="#eef1f6" vertical={false} />
                <XAxis dataKey="period" tick={axisStyle} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={axisStyle} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => [number(value), "Units sold"]} contentStyle={tooltipStyle} />
                <Legend />
                <Line type="monotone" dataKey="units" name="Units sold" stroke="#3478f6" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartPanel>

      <ChartPanel title="Revenue trend" description="Revenue by month, calculated from imported sales">
        {monthlySales.length < 2 ? <ChartEmpty message="At least two months of sales are needed to show a revenue trend." /> : (
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySales}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3478f6" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#3478f6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#eef1f6" vertical={false} />
                <XAxis dataKey="period" tick={axisStyle} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(value) => `₹${number(value)}`} tick={axisStyle} tickLine={false} axisLine={false} width={72} />
                <Tooltip formatter={(value) => [currency(value), "Revenue"]} contentStyle={tooltipStyle} />
                <Legend />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#3478f6" strokeWidth={2.5} fill="url(#revenueFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartPanel>

      <ChartPanel title="Product-wise sales" description="Top 10 products by units sold">
        {!productSales.length ? <ChartEmpty message="No product sales are available yet." /> : (
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productSales.slice(0, 10)} margin={{ left: 4, right: 8 }}>
                <CartesianGrid stroke="#eef1f6" vertical={false} />
                <XAxis dataKey="product" tick={axisStyle} tickLine={false} axisLine={false} interval={0} angle={-18} textAnchor="end" height={54} />
                <YAxis allowDecimals={false} tick={axisStyle} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => [number(value), "Units sold"]} contentStyle={tooltipStyle} />
                <Legend />
                <Bar dataKey="units" name="Units sold" fill="#14b8a6" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartPanel>

      <ChartPanel
        title="Category-wise revenue"
        description="Revenue grouped by uploaded category"
      >
        {!categoryRevenue.length || categoriesUnavailable ? <ChartEmpty message="Category data was not supplied, so revenue cannot be split into meaningful category groups." /> : (
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryRevenue} dataKey="revenue" nameKey="category" innerRadius={62} outerRadius={92} paddingAngle={3}>
                  {categoryRevenue.map((item, index) => (
                    <Cell key={item.category} fill={categoryColors[index % categoryColors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [currency(value), "Revenue"]} contentStyle={tooltipStyle} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartPanel>

      <ChartPanel title="Inventory analysis" description="12 lowest current stock levels; stock is not sales volume">
        {!inventory.length ? <ChartEmpty message="Inventory levels are unavailable. Add products or import a CSV containing stock." /> : (
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inventory.slice(0, 12)} margin={{ left: 4, right: 8 }}>
                <CartesianGrid stroke="#eef1f6" vertical={false} />
                <XAxis dataKey="name" tick={axisStyle} tickLine={false} axisLine={false} interval={0} angle={-18} textAnchor="end" height={54} />
                <YAxis allowDecimals={false} tick={axisStyle} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value) => [number(value), "Units in stock"]}
                  contentStyle={tooltipStyle}
                />
                <Legend />
                <Bar dataKey="stock" name="Units in stock" radius={[5, 5, 0, 0]}>
                  {inventory.slice(0, 12).map((item) => (
                    <Cell
                      key={item._id}
                      fill={item.stock <= item.lowStockThreshold ? "#f16a7b" : "#8b5cf6"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartPanel>

      <ChartPanel title="Top 5 best-selling products" description="Ranked by total units sold">
        {!topProducts.length ? <ChartEmpty message="Best sellers will appear after sales are imported." /> : (
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical" margin={{ left: 12, right: 16 }}>
                <CartesianGrid stroke="#eef1f6" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={axisStyle} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="product" width={110} tick={axisStyle} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => [number(value), "Units sold"]} contentStyle={tooltipStyle} />
                <Legend />
                <Bar dataKey="units" name="Units sold" fill="#f59e0b" radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartPanel>
    </section>
  );
}
