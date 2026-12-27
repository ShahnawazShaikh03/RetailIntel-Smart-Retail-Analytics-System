import { Product } from "../models/Product.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function validateProduct(body) {
  const { name, price, stock, lowStockThreshold } = body;
  if (typeof name !== "string" || !name.trim()) {
    throw new AppError(400, "Product name is required");
  }
  if (!Number.isFinite(Number(price)) || Number(price) < 0) {
    throw new AppError(400, "Price must be a non-negative number");
  }
  if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
    throw new AppError(400, "Stock must be a non-negative integer");
  }
  if (lowStockThreshold !== undefined && (!Number.isInteger(Number(lowStockThreshold)) || Number(lowStockThreshold) < 0)) {
    throw new AppError(400, "Low-stock threshold must be a non-negative integer");
  }
}

export const listProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ userId: req.userId }).sort({ name: 1 }).lean();
  res.json({ products });
});

export const createProduct = asyncHandler(async (req, res) => {
  const body = req.body || {};
  validateProduct(body);
  const product = await Product.create({
    ...body,
    category: body.category?.trim() || "Uncategorized",
    userId: req.userId
  });
  res.status(201).json({ product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const body = req.body || {};
  validateProduct(body);
  const { name, sku, category, price, stock, lowStockThreshold } = body;
  const updates = { name, sku, category, price, stock, lowStockThreshold };
  if (category !== undefined) updates.category = category.trim() || "Uncategorized";
  for (const key of Object.keys(updates)) {
    if (updates[key] === undefined) delete updates[key];
  }
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!product) {
    throw new AppError(404, "Product not found");
  }
  res.json({ product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!product) {
    throw new AppError(404, "Product not found");
  }
  res.status(204).end();
});
