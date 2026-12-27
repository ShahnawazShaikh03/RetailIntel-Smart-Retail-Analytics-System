import {
  getAnalytics,
  getAnalyticsOverview,
  getBusinessInsights,
  getDashboard,
  getDailySalesSeries
} from "../services/analyticsService.js";
import { requestForecast } from "../services/forecastService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const dashboard = asyncHandler(async (req, res) => {
  res.json(await getDashboard(req.userId));
});

export const overview = asyncHandler(async (req, res) => {
  res.json(await getAnalyticsOverview(req.userId));
});

export const analytics = asyncHandler(async (req, res) => {
  res.json(await getAnalytics(req.userId, req.query));
});

export const insights = asyncHandler(async (req, res) => {
  res.json(await getBusinessInsights(req.userId));
});

export const forecast = asyncHandler(async (req, res) => {
  const series = await getDailySalesSeries(req.userId);
  if (series.length < 2) {
    return res.status(422).json({ error: "At least two daily sales periods are required to forecast" });
  }

  res.json(await requestForecast(series));
});
