import { createHash } from "node:crypto";
import { parse } from "csv-parse/sync";
import { Product } from "../models/Product.js";
import { Sale } from "../models/Sale.js";
import { Upload } from "../models/Upload.js";
import { AppError } from "../utils/AppError.js";
import { parseDateOnly } from "../utils/date.js";

const headerAliases = {
  date: ["date", "sale_date", "transaction_date", "order_date", "sold_at", "datetime"],
  product: ["product", "product_name", "item", "item_name"],
  category: ["category", "category_name", "product_category", "department"],
  quantity: ["units_sold", "units", "quantity", "qty", "sold_units", "sales_quantity"],
  price: ["price", "unit_price", "selling_price", "sale_price"],
  revenue: ["revenue", "total_revenue", "sales_amount", "total_sales", "total_amount", "gross_sales", "amount"],
  stock: ["stock", "stock_on_hand", "current_stock", "inventory", "stock_level", "available_stock"],
  orderId: ["order_id", "orderid", "transaction_id", "transactionid", "invoice_id", "receipt_id", "bill_no"]
};

const aliasesToField = new Map(
  Object.entries(headerAliases).flatMap(([field, aliases]) => aliases.map((alias) => [alias, field]))
);

function normalizeHeader(header) {
  return String(header)
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function resolveColumnMap(headers) {
  const map = {};
  const mappedColumns = {};

  headers.forEach((header, index) => {
    const field = aliasesToField.get(normalizeHeader(header));
    if (!field) return;
    if (map[field] !== undefined) {
      throw new AppError(400, `CSV has multiple columns mapped to "${field}"`, [
        mappedColumns[field],
        String(header).trim()
      ]);
    }
    map[field] = index;
    mappedColumns[field] = String(header).trim();
  });

  const missing = ["date", "product", "quantity"].filter((field) => map[field] === undefined);
  if (map.price === undefined && map.revenue === undefined) {
    missing.push("price or revenue");
  }
  if (missing.length) {
    throw new AppError(
      400,
      `Unsupported CSV: missing required fields (${missing.join(", ")})`,
      { missing, availableColumns: headers.map((header) => String(header).trim()) }
    );
  }

  return { map, mappedColumns };
}

function parseCsvDate(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const text = value.trim();
  const isoDate = parseDateOnly(text);
  if (isoDate) return isoDate;

  const usDate = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (usDate) {
    const [, month, day, year] = usDate;
    return parseDateOnly(`${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`);
  }

  const timestamp = /^(\d{4}-\d{2}-\d{2})[T ]/.exec(text);
  if (timestamp && parseDateOnly(timestamp[1])) {
    const parsed = new Date(text);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function parseNumericCell(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim().replace(/[,₹$£€\s]/g, "");
  if (!text || !/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

export function validateSalesCsv(buffer) {
  let records;
  try {
    records = parse(buffer, {
      bom: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: false
    });
  } catch (error) {
    throw new AppError(400, `CSV parsing failed: ${error.message}`);
  }

  if (records.length < 2) {
    throw new AppError(400, "CSV contains a header but no data rows");
  }

  const [headers, ...dataRows] = records;
  const { map, mappedColumns } = resolveColumnMap(headers);
  const hasStockColumn = map.stock !== undefined;
  const issues = [];
  const warnings = [];
  const rows = [];
  const occurrences = new Map();

  for (let index = 0; index < dataRows.length; index += 1) {
    const cells = dataRows[index];
    const rowNumber = index + 2;
    const cell = (field) => map[field] === undefined ? null : cells[map[field]];
    const soldAt = parseCsvDate(cell("date"));
    const productName = cell("product")?.trim() || "";
    const quantity = parseNumericCell(cell("quantity"));
    const rawPrice = cell("price");
    const rawRevenue = cell("revenue");
    const hasRawPrice = rawPrice !== null && rawPrice.trim() !== "";
    const hasRawRevenue = rawRevenue !== null && rawRevenue.trim() !== "";
    const parsedPrice = hasRawPrice ? parseNumericCell(rawPrice) : null;
    const parsedRevenue = hasRawRevenue ? parseNumericCell(rawRevenue) : null;
    const category = cell("category")?.trim() || null;
    const sourceOrderId = cell("orderId")?.trim() || null;

    const problems = [];
    if (!soldAt) problems.push("Date must use YYYY-MM-DD or MM/DD/YYYY format");
    if (!productName) problems.push("Product is required");
    if (!Number.isInteger(quantity) || quantity <= 0) problems.push("Units_Sold must be a positive integer");
    if (productName.length > 160) problems.push("Product name cannot exceed 160 characters");
    if (category?.length > 100) problems.push("Category cannot exceed 100 characters");
    if (sourceOrderId?.length > 160) problems.push("Order ID cannot exceed 160 characters");
    if (hasRawPrice && (parsedPrice === null || parsedPrice < 0)) {
      problems.push("Price must be a non-negative number");
    }
    if (hasRawRevenue && (parsedRevenue === null || parsedRevenue < 0)) {
      problems.push("Revenue must be a non-negative number");
    }

    let unitPrice = parsedPrice;
    let revenue = parsedRevenue;
    if (quantity > 0) {
      if (unitPrice === null && revenue !== null) unitPrice = revenue / quantity;
      if (revenue === null && unitPrice !== null) revenue = quantity * unitPrice;
    }
    if (unitPrice === null || revenue === null || !Number.isFinite(unitPrice) || !Number.isFinite(revenue)) {
      problems.push("A valid Price or Revenue value is required");
    }

    let stock = null;
    if (hasStockColumn) {
      const rawStock = cell("stock");
      const parsedStock = rawStock?.trim() ? parseNumericCell(rawStock) : null;
      if (Number.isInteger(parsedStock) && parsedStock >= 0) {
        stock = parsedStock;
      } else {
        warnings.push({
          row: rowNumber,
          message: "Stock is missing or invalid; sales imported without changing inventory."
        });
      }
    }

    if (problems.length) {
      issues.push({ row: rowNumber, message: problems.join("; ") });
      continue;
    }

    const canonical = stock !== null && !sourceOrderId && revenue === quantity * unitPrice
      ? JSON.stringify([soldAt.toISOString(), productName, quantity, unitPrice, stock])
      : JSON.stringify([soldAt.toISOString(), sourceOrderId, productName, quantity, unitPrice, revenue]);
    const occurrence = occurrences.get(canonical) || 0;
    occurrences.set(canonical, occurrence + 1);
    const transactionId = createHash("sha256").update(`${canonical}:${occurrence}`).digest("hex");
    rows.push({
      rowNumber,
      transactionId,
      orderId: sourceOrderId,
      soldAt,
      productName,
      category,
      quantity,
      unitPrice,
      stock,
      revenue
    });
  }

  return {
    rows,
    errors: issues,
    warnings,
    totalRows: dataRows.length,
    mappedColumns,
    hasStockColumn
  };
}

export async function importSalesCsv({ userId, filename, buffer }) {
  const checksum = createHash("sha256").update(buffer).digest("hex");
  const existingUpload = await Upload.findOne({ userId, checksum });
  if (existingUpload) {
    throw new AppError(409, "This exact CSV file has already been uploaded");
  }

  const {
    rows,
    errors: issues,
    warnings,
    totalRows,
    mappedColumns
  } = validateSalesCsv(buffer);
  const productSnapshots = new Map();
  for (const row of rows) {
    if (row.stock === null) continue;
    const snapshot = productSnapshots.get(row.productName);
    if (!snapshot || row.soldAt > snapshot.soldAt) {
      productSnapshots.set(row.productName, row);
    }
  }
  if (productSnapshots.size) {
    await Product.bulkWrite(
      [...productSnapshots].map(([name, row]) => ({
        updateOne: {
          filter: { userId, name },
          update: {
            $setOnInsert: {
              userId,
              name,
              category: row.category || "Uncategorized",
              price: row.unitPrice,
              stock: row.stock,
              lowStockThreshold: 10
            }
          },
          upsert: true
        }
      })),
      { ordered: true }
    );
  }

  const productNames = [...new Set(rows.map((row) => row.productName))];
  const products = productNames.length
    ? await Product.find({ userId, name: { $in: productNames } }).select("_id name category").lean()
    : [];
  const productByName = new Map(products.map((product) => [product.name, product]));
  const transactionIds = rows.map((row) => row.transactionId);
  const existingIds = transactionIds.length
    ? new Set(await Sale.find({ userId, transactionId: { $in: transactionIds } }).distinct("transactionId"))
    : new Set();
  const sales = rows
    .filter((row) => !existingIds.has(row.transactionId))
    .map(({ transactionId, orderId, soldAt, productName, category, quantity, unitPrice, revenue }) => ({
      userId,
      transactionId,
      orderId,
      productId: productByName.get(productName)?._id || null,
      productName,
      category: category || productByName.get(productName)?.category || "Uncategorized",
      quantity,
      unitPrice,
      revenue,
      soldAt
    }));
  let duplicateRows = rows.length - sales.length;

  if (sales.length) {
    try {
      await Sale.insertMany(sales, { ordered: false });
    } catch (error) {
      if (error.code !== 11000 && !error.writeErrors?.every((entry) => entry.code === 11000)) {
        throw error;
      }
      duplicateRows += error.writeErrors?.length || 0;
    }
  }

  const status = issues.length
    ? (sales.length || duplicateRows ? "completed_with_errors" : "failed")
    : "completed";
  const upload = await Upload.create({
    userId,
    filename,
    checksum,
    status,
    totalRows,
    importedRows: sales.length,
    duplicateRows,
    rowErrors: issues.slice(0, 100),
    warnings: warnings.slice(0, 100),
    mappedColumns
  });

  return {
    upload,
    status: upload.status,
    errors: issues,
    warnings,
    mappedColumns,
    importedRows: sales.length,
    duplicateRows,
    totalRows
  };
}
