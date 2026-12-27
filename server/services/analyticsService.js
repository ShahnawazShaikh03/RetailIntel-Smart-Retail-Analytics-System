import { Product } from "../models/Product.js";
import { Sale } from "../models/Sale.js";
import { parseDateOnly } from "../utils/date.js";

const dateFormats = {
  daily: "%Y-%m-%d",
  weekly: "%G-W%V",
  monthly: "%Y-%m",
  yearly: "%Y"
};

function salesMatch(userId, from, to) {
  const match = { userId };
  if (from || to) {
    match.soldAt = {};
    if (from) match.soldAt.$gte = new Date(from);
    if (to) match.soldAt.$lte = new Date(to);
  }
  return match;
}

export async function getDashboard(userId) {
  const now = new Date();
  const currentStart = new Date(now);
  currentStart.setUTCDate(currentStart.getUTCDate() - 30);
  const previousStart = new Date(currentStart);
  previousStart.setUTCDate(previousStart.getUTCDate() - 30);

  const [allTime, current, previous, recentSales, lowStockProducts, bestProducts, trend] = await Promise.all([
    Sale.aggregate([
      { $match: { userId } },
      { $group: { _id: null, revenue: { $sum: "$revenue" }, orders: { $sum: 1 }, quantity: { $sum: "$quantity" } } }
    ]),
    Sale.aggregate([
      { $match: { userId, soldAt: { $gte: currentStart, $lte: now } } },
      { $group: { _id: null, revenue: { $sum: "$revenue" }, orders: { $sum: 1 } } }
    ]),
    Sale.aggregate([
      { $match: { userId, soldAt: { $gte: previousStart, $lt: currentStart } } },
      { $group: { _id: null, revenue: { $sum: "$revenue" } } }
    ]),
    Sale.find({ userId }).sort({ soldAt: -1 }).limit(8).lean(),
    Product.find({
      userId,
      $expr: { $lte: ["$stock", "$lowStockThreshold"] }
    }).sort({ stock: 1 }).limit(8).lean(),
    Sale.aggregate([
      { $match: { userId } },
      { $group: { _id: "$productName", revenue: { $sum: "$revenue" }, quantity: { $sum: "$quantity" } } },
      { $sort: { revenue: -1 } },
      { $limit: 5 }
    ]),
    Sale.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$soldAt", timezone: "UTC" } },
          revenue: { $sum: "$revenue" },
          orders: { $sum: 1 }
        }
      },
      { $sort: { _id: -1 } },
      { $limit: 12 },
      { $sort: { _id: 1 } }
    ])
  ]);

  const total = allTime[0] || { revenue: 0, orders: 0, quantity: 0 };
  const current30Days = current[0] || { revenue: 0, orders: 0 };
  const previous30Days = previous[0]?.revenue || 0;
  const revenueGrowth = previous30Days === 0
    ? null
    : ((current30Days.revenue - previous30Days) / previous30Days) * 100;

  return {
    metrics: {
      totalRevenue: total.revenue,
      totalSales: total.quantity,
      totalOrders: total.orders,
      averageOrderValue: total.orders ? total.revenue / total.orders : 0,
      revenueGrowth: revenueGrowth === null ? null : Number(revenueGrowth.toFixed(1)),
      revenueLast30Days: current30Days.revenue
    },
    trend: trend.map((row) => ({ period: row._id, revenue: row.revenue, orders: row.orders })),
    recentTransactions: recentSales,
    lowStockProducts,
    bestProducts
  };
}

export async function getAnalyticsOverview(userId) {
  const [dashboard, totals, dailySales, monthlySales, productSales, categoryRevenue, topProducts, inventory] =
    await Promise.all([
      getDashboard(userId),
      Sale.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: null,
            revenue: { $sum: "$revenue" },
            units: { $sum: "$quantity" },
            orders: { $addToSet: { $ifNull: ["$orderId", "$transactionId"] } }
          }
        },
        {
          $project: {
            _id: 0,
            revenue: 1,
            units: 1,
            totalOrders: { $size: "$orders" }
          }
        }
      ]),
      Sale.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$soldAt", timezone: "UTC" } },
            revenue: { $sum: "$revenue" },
            units: { $sum: "$quantity" },
            orders: { $addToSet: { $ifNull: ["$orderId", "$transactionId"] } }
          }
        },
        {
          $project: {
            _id: 0,
            period: "$_id",
            revenue: 1,
            units: 1,
            orders: { $size: "$orders" }
          }
        },
        { $sort: { period: 1 } }
      ]),
      Sale.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$soldAt", timezone: "UTC" } },
            revenue: { $sum: "$revenue" },
            units: { $sum: "$quantity" }
          }
        },
        { $project: { _id: 0, period: "$_id", revenue: 1, units: 1 } },
        { $sort: { period: 1 } }
      ]),
      Sale.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: "$productName",
            revenue: { $sum: "$revenue" },
            units: { $sum: "$quantity" }
          }
        },
        { $project: { _id: 0, product: "$_id", revenue: 1, units: 1 } },
        { $sort: { units: -1, product: 1 } },
        { $limit: 20 }
      ]),
      Sale.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: { $ifNull: ["$category", "Uncategorized"] },
            revenue: { $sum: "$revenue" }
          }
        },
        { $project: { _id: 0, category: "$_id", revenue: 1 } },
        { $sort: { revenue: -1, category: 1 } }
      ]),
      Sale.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: "$productName",
            revenue: { $sum: "$revenue" },
            units: { $sum: "$quantity" }
          }
        },
        { $project: { _id: 0, product: "$_id", revenue: 1, units: 1 } },
        { $sort: { units: -1, product: 1 } },
        { $limit: 5 }
      ]),
      Product.find({ userId })
        .select("name category stock lowStockThreshold")
        .sort({ stock: 1, name: 1 })
        .lean()
    ]);

  const totalsRow = totals[0] || { revenue: 0, units: 0, totalOrders: 0 };
  return {
    ...dashboard,
    metrics: {
      ...dashboard.metrics,
      totalRevenue: totalsRow.revenue,
      totalSales: totalsRow.units,
      totalUnitsSold: totalsRow.units,
      totalOrders: totalsRow.totalOrders,
      averageOrderValue: totalsRow.totalOrders ? totalsRow.revenue / totalsRow.totalOrders : 0
    },
    dailySales,
    monthlySales,
    productSales,
    categoryRevenue,
    topProducts,
    inventory
  };
}

export async function getAnalytics(userId, { period = "monthly", from, to } = {}) {
  const format = dateFormats[period];
  if (!format) {
    const error = new Error("Period must be daily, weekly, monthly, or yearly");
    error.status = 400;
    throw error;
  }

  for (const [label, value] of [["from", from], ["to", to]]) {
    if (value !== undefined && !parseDateOnly(value)) {
      const error = new Error(`${label} must use YYYY-MM-DD format`);
      error.status = 400;
      throw error;
    }
  }
  if (from && to && from > to) {
    const error = new Error("from must be earlier than or equal to to");
    error.status = 400;
    throw error;
  }

  const match = salesMatch(userId, from, to);
  const [trend, products, categories] = await Promise.all([
    Sale.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format, date: "$soldAt", timezone: "UTC" } },
          revenue: { $sum: "$revenue" },
          units: { $sum: "$quantity" },
          orders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    Sale.aggregate([
      { $match: match },
      { $group: { _id: "$productName", revenue: { $sum: "$revenue" }, units: { $sum: "$quantity" } } },
      { $sort: { revenue: -1 } },
      { $limit: 20 }
    ]),
    Sale.aggregate([
      { $match: match },
      { $group: { _id: "$category", revenue: { $sum: "$revenue" }, units: { $sum: "$quantity" } } },
      { $sort: { revenue: -1 } }
    ])
  ]);

  return {
    period,
    trend: trend.map((row) => ({ period: row._id, revenue: row.revenue, units: row.units, orders: row.orders })),
    products: products.map((row) => ({ product: row._id, revenue: row.revenue, units: row.units })),
    categories: categories.map((row) => ({ category: row._id || "Uncategorized", revenue: row.revenue, units: row.units }))
  };
}

export async function getBusinessInsights(userId) {
  const [top, bottom, categories, lowStockProducts, firstAndLast] = await Promise.all([
    Sale.aggregate([
      { $match: { userId } },
      { $group: { _id: "$productName", revenue: { $sum: "$revenue" }, units: { $sum: "$quantity" } } },
      { $sort: { units: -1 } },
      { $limit: 1 }
    ]),
    Sale.aggregate([
      { $match: { userId } },
      { $group: { _id: "$productName", revenue: { $sum: "$revenue" }, units: { $sum: "$quantity" } } },
      { $sort: { units: 1 } },
      { $limit: 1 }
    ]),
    Sale.aggregate([
      { $match: { userId } },
      { $group: { _id: "$category", revenue: { $sum: "$revenue" } } },
      { $sort: { revenue: -1 } },
      { $limit: 1 }
    ]),
    Product.find({ userId, $expr: { $lte: ["$stock", "$lowStockThreshold"] } }).sort({ stock: 1 }).limit(20).lean(),
    Sale.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$soldAt", timezone: "UTC" } },
          revenue: { $sum: "$revenue" }
        }
      },
      { $sort: { _id: 1 } },
      { $group: { _id: null, first: { $first: "$$ROOT" }, last: { $last: "$$ROOT" } } }
    ])
  ]);

  const periods = firstAndLast[0];
  const revenueChange = periods?.first?._id !== periods?.last?._id && periods?.first?.revenue
    ? ((periods.last.revenue - periods.first.revenue) / periods.first.revenue) * 100
    : null;

  return {
    bestSellingProduct: top[0] || null,
    leastSellingProduct: bottom[0] || null,
    highestRevenueCategory: categories[0] || null,
    lowStockProducts,
    revenueChangePercent: revenueChange === null ? null : Number(revenueChange.toFixed(1))
  };
}

export async function getDailySalesSeries(userId) {
  return Sale.aggregate([
    { $match: { userId } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$soldAt", timezone: "UTC" } },
        sales: { $sum: "$revenue" }
      }
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: "$_id", sales: 1 } }
  ]);
}
