import { Sale } from "../models/Sale.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parseDateOnly } from "../utils/date.js";

export const listSales = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
  const filter = { userId: req.userId };
  if (req.query.from || req.query.to) {
    for (const [label, value] of [["from", req.query.from], ["to", req.query.to]]) {
      if (value !== undefined && !parseDateOnly(value)) {
        throw new AppError(400, `${label} must use YYYY-MM-DD format`);
      }
    }
    if (req.query.from && req.query.to && req.query.from > req.query.to) {
      throw new AppError(400, "from must be earlier than or equal to to");
    }
    filter.soldAt = {};
    if (req.query.from) filter.soldAt.$gte = new Date(req.query.from);
    if (req.query.to) filter.soldAt.$lte = new Date(req.query.to);
  }
  const [sales, total] = await Promise.all([
    Sale.find(filter).sort({ soldAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Sale.countDocuments(filter)
  ]);
  res.json({ sales, page, limit, total });
});
