# REST API

Base URL: `http://localhost:5000/api` in local development and `/api` in production through the Vercel rewrite. JSON responses use standard HTTP status codes. Authentication uses the HTTP-only `retailintel_token` cookie; send requests with credentials enabled. Business routes require a valid session and always filter records by the authenticated account.

## Authentication

| Method | Route | Description |
|---|---|---|
| `POST` | `/auth/register` | Register `{ "name", "email", "password" }`; password must contain 10–128 characters. |
| `POST` | `/auth/login` | Sign in with `{ "email", "password" }`. |
| `POST` | `/auth/logout` | Clear the session cookie. |
| `GET` | `/auth/me` | Return the current user. |

Authentication attempts are rate-limited. Responses never include password hashes.

## Analytics and forecasts

| Method | Route | Description |
|---|---|---|
| `GET` | `/analytics/overview` | Account-scoped KPI metrics, daily/monthly series, product/category performance, top 5 by units, recent sales, and product inventory used by the dashboard charts. |
| `GET` | `/analytics/dashboard` | Account totals, trailing-30-day revenue growth, monthly trend, recent transactions, low-stock products, and top products. |
| `GET` | `/analytics/sales?period=daily\|weekly\|monthly\|yearly` | Sales trend, product and category summaries. Optional `from` and `to` use `YYYY-MM-DD`. |
| `GET` | `/analytics/insights` | Best/least-selling product, top revenue category, low-stock list, and first-to-latest monthly revenue change. |
| `GET` | `/analytics/forecast` | Forecast daily revenue for the next 30 days through the ML service. Requires at least two unique sales dates. |

Forecast output includes the model, forecast points, horizon, and holdout MAE/RMSE/R² metrics.

## Products and sales

| Method | Route | Description |
|---|---|---|
| `GET` | `/products` | List the signed-in user’s inventory. |
| `POST` | `/products` | Create `{ "name", "sku", "category", "price", "stock", "lowStockThreshold" }`. |
| `PUT` | `/products/:id` | Update a product using the same validated fields. |
| `DELETE` | `/products/:id` | Delete a product. |
| `GET` | `/sales?page=1&limit=25` | Paginated sales history. Optional `from` and `to` filter dates. |

Product names are unique per account. Stock and quantities are non-negative/positive integers; low-stock alerts trigger at or below each product’s threshold.

## CSV imports

| Method | Route | Description |
|---|---|---|
| `POST` | `/uploads` | Multipart form field `file` with a CSV, maximum 5 MB. |
| `GET` | `/uploads` | Most recent 50 upload reports. |

The required CSV fields are a date, product, units sold, and either price or revenue. Header matching is case-insensitive and ignores spaces/punctuation; common alternatives include `Sale Date`, `Item`, `Qty`, `Unit Price`, `Total Revenue`, and `Inventory`. Category, stock, and order ID are optional. Revenue is calculated as units × price when absent; when price is absent but revenue exists, unit price is derived from revenue/units. Invalid required values are reported with row numbers while valid rows are imported. Missing/invalid optional stock is warned about and never treated as zero. Repeated transactions and repeated uploads are skipped. A transaction ID is derived from validated row contents when the source has no transaction/order identifier. Products not already in inventory are created with the latest available stock snapshot.

## Health and error responses

`GET /api/health` checks API availability. Errors have the shape `{ "error": "message", "details": [] }` where details apply. `400` indicates invalid input, `401` an unauthenticated request, `404` a missing route or record, `409` a conflict, and `503` an unavailable forecast service. Forecast-service connection failures return `Forecasting service currently unavailable`.
