import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { validateSalesCsv } from "../services/csvImportService.js";

const headers = "Date,Product,Units_Sold,Price,Stock";

test("validates the existing project CSV schema and normalizes rows", () => {
  const buffer = Buffer.from(`${headers},Category\n2025-09-01,Milk,10,25,20,Grocery\n`);

  const result = validateSalesCsv(buffer);

  assert.equal(result.totalRows, 1);
  assert.equal(result.errors.length, 0);
  assert.equal(result.rows[0].productName, "Milk");
  assert.equal(result.rows[0].category, "Grocery");
  assert.equal(result.rows[0].revenue, 250);
});

test("accepts every row in the existing 2025 retail sample", () => {
  const sample = readFileSync(new URL("../../RetailIntel_SalesData_2025.csv", import.meta.url));

  const result = validateSalesCsv(sample);

  assert.equal(result.totalRows, 3167);
  assert.equal(result.rows.length, 3167);
  assert.equal(result.errors.length, 0);
});

test("returns row-specific errors without dropping valid rows", () => {
  const buffer = Buffer.from(`${headers}\n2025-09-01,Milk,10,25,20\n2025-02-30,Bread,0,-1,stock\n`);

  const result = validateSalesCsv(buffer);

  assert.equal(result.rows.length, 1);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].row, 3);
  assert.match(result.errors[0].message, /Date/);
  assert.match(result.errors[0].message, /Units_Sold/);
  assert.match(result.errors[0].message, /Price/);
  assert.match(result.warnings[0].message, /Stock/);
});

test("rejects CSVs missing required columns", () => {
  assert.throws(
    () => validateSalesCsv(Buffer.from("Date,Product\n2025-09-01,Milk\n")),
    { message: "Unsupported CSV: missing required fields (quantity, price or revenue)" }
  );
});

test("maps alternate headers, accepts revenue without price, and parses US dates", () => {
  const buffer = Buffer.from(
    "Order Date,Item Name,Qty,Total Revenue,Department,Order ID\n09/01/2025,Milk,4,50,Grocery,ORDER-7\n"
  );

  const result = validateSalesCsv(buffer);

  assert.equal(result.errors.length, 0);
  assert.equal(result.rows[0].soldAt.toISOString(), "2025-09-01T00:00:00.000Z");
  assert.equal(result.rows[0].unitPrice, 12.5);
  assert.equal(result.rows[0].revenue, 50);
  assert.equal(result.rows[0].category, "Grocery");
  assert.equal(result.rows[0].orderId, "ORDER-7");
  assert.equal(result.rows[0].stock, null);
});

test("keeps valid sales when optional stock is absent or invalid", () => {
  const buffer = Buffer.from(
    "Date,Product,Units Sold,Price,Stock Level\n2025-09-01,Milk,4,12.5,unknown\n"
  );

  const result = validateSalesCsv(buffer);

  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].stock, null);
  assert.equal(result.errors.length, 0);
  assert.equal(result.warnings.length, 1);
});

test("rejects ambiguous mapped columns and retains duplicate source rows", () => {
  assert.throws(
    () => validateSalesCsv(Buffer.from("Date,Sale Date,Product,Quantity,Price\n2025-09-01,2025-09-01,Milk,1,10\n")),
    { message: 'CSV has multiple columns mapped to "date"' }
  );

  const duplicateRows = validateSalesCsv(
    Buffer.from(`${headers}\n2025-09-01,Milk,1,10,5\n2025-09-01,Milk,1,10,5\n`)
  );
  assert.equal(duplicateRows.rows.length, 2);
  assert.notEqual(duplicateRows.rows[0].transactionId, duplicateRows.rows[1].transactionId);
});
