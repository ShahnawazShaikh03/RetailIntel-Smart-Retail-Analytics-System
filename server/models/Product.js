import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    sku: { type: String, trim: true, maxlength: 80, default: "" },
    category: { type: String, trim: true, maxlength: 100, default: "Uncategorized" },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, validate: Number.isInteger },
    lowStockThreshold: { type: Number, min: 0, default: 10, validate: Number.isInteger }
  },
  { timestamps: true }
);

productSchema.index({ userId: 1, name: 1 }, { unique: true });
productSchema.index({ userId: 1, stock: 1 });

export const Product = mongoose.model("Product", productSchema);
