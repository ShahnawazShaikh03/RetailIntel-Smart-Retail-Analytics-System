import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import test from "node:test";
import { getAnalyticsOverview } from "../services/analyticsService.js";
import { importSalesCsv } from "../services/csvImportService.js";
import { Product } from "../models/Product.js";
import { Sale } from "../models/Sale.js";
import { Upload } from "../models/Upload.js";
import { User } from "../models/User.js";

const mongoUri = process.env.TEST_MONGODB_URI;

test("imports varied CSVs and returns account-scoped chart data", { skip: !mongoUri }, async () => {
  await mongoose.connect(mongoUri);
  const marker = randomUUID();
  const user = await User.create({
    name: "Analytics test",
    email: `${marker}@example.test`,
    passwordHash: "test-password-hash"
  });
  const otherUser = await User.create({
    name: "Other analytics test",
    email: `other-${marker}@example.test`,
    passwordHash: "test-password-hash"
  });

  try {
    const firstCsv = [
      "Sale Date,Item,Qty,Unit Price,Department,Inventory,Order ID",
      "2025-01-01,Tea,2,10,Drinks,5,ORDER-1",
      "2025-01-01,Cup,1,25,Houseware,0,ORDER-1",
      "2025-02-01,Tea,3,10,Drinks,4,ORDER-2"
    ].join("\n");
    const first = await importSalesCsv({
      userId: user._id,
      filename: "first.csv",
      buffer: Buffer.from(firstCsv)
    });

    assert.equal(first.status, "completed");
    assert.equal(first.importedRows, 3);

    const alternateCsv = [
      "Date,Product,Quantity,Total Revenue,Order ID",
      "03/01/2025,Milk,4,80,ORDER-3",
      "2025-03-02,Bread,invalid,30,ORDER-4"
    ].join("\n");
    const second = await importSalesCsv({
      userId: user._id,
      filename: "second.csv",
      buffer: Buffer.from(alternateCsv)
    });

    assert.equal(second.status, "completed_with_errors");
    assert.equal(second.importedRows, 1);
    assert.equal(second.errors.length, 1);

    const duplicateCsv = [
      "Date,Product,Units_Sold,Price,Category,Stock,Order ID",
      "2025-01-01,Tea,2,10,Drinks,5,ORDER-1"
    ].join("\n");
    const duplicate = await importSalesCsv({
      userId: user._id,
      filename: "duplicate-row.csv",
      buffer: Buffer.from(duplicateCsv)
    });
    assert.equal(duplicate.importedRows, 0);
    assert.equal(duplicate.duplicateRows, 1);

    const overview = await getAnalyticsOverview(user._id);
    assert.equal(overview.metrics.totalRevenue, 155);
    assert.equal(overview.metrics.totalUnitsSold, 10);
    assert.equal(overview.metrics.totalOrders, 3);
    assert.equal(overview.metrics.averageOrderValue, 155 / 3);
    assert.equal(overview.dailySales.length, 3);
    assert.equal(overview.monthlySales.length, 3);
    assert.equal(overview.productSales.find((row) => row.product === "Tea").units, 5);
    assert.equal(overview.categoryRevenue.find((row) => row.category === "Drinks").revenue, 50);
    assert.equal(overview.topProducts[0].product, "Tea");
    assert.equal(overview.inventory.length, 2);
    assert.equal(overview.inventory.find((row) => row.name === "Cup").stock, 0);

    const otherOverview = await getAnalyticsOverview(otherUser._id);
    assert.equal(otherOverview.metrics.totalOrders, 0);
    assert.equal(otherOverview.dailySales.length, 0);
    assert.equal(otherOverview.inventory.length, 0);
  } finally {
    await Promise.all([
      Sale.deleteMany({ userId: { $in: [user._id, otherUser._id] } }),
      Product.deleteMany({ userId: { $in: [user._id, otherUser._id] } }),
      Upload.deleteMany({ userId: { $in: [user._id, otherUser._id] } }),
      User.deleteMany({ _id: { $in: [user._id, otherUser._id] } })
    ]);
    await mongoose.disconnect();
  }
});
