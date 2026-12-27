import mongoose from "mongoose";

const saleSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    transactionId: { type: String, required: true, maxlength: 160 },
    orderId: { type: String, trim: true, maxlength: 160, default: null },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
    productName: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: String, trim: true, maxlength: 100, default: "Uncategorized" },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    unitPrice: { type: Number, required: true, min: 0 },
    revenue: { type: Number, required: true, min: 0 },
    soldAt: { type: Date, required: true }
  },
  { timestamps: true }
);

saleSchema.index({ userId: 1, transactionId: 1 }, { unique: true });
saleSchema.index({ userId: 1, orderId: 1 });
saleSchema.index({ userId: 1, soldAt: -1 });
saleSchema.index({ userId: 1, productName: 1, soldAt: -1 });

export const Sale = mongoose.model("Sale", saleSchema);
