# RetailIntel

RetailIntel is a business intelligence workspace for small retailers. It brings sales imports, inventory control, and practical performance insights into one account-scoped dashboard.

After each successful sales import, the dashboard refreshes its MongoDB analytics and renders responsive sales, revenue, product, category, top-seller, and inventory charts automatically.

## Architecture

- **Client:** React, Vite, Tailwind CSS, React Router, Axios, Recharts, and Lucide.
- **API:** Node.js, Express, and Mongoose. JWTs are stored in HTTP-only cookies; all business records are scoped to the authenticated user.
- **Database:** MongoDB collections for users, products, sales, and import reports.
- **Forecasting:** A separate FastAPI service uses Pandas, NumPy, and scikit-learn to estimate daily sales and report evaluation metrics.
- **API reference:** See [docs/API.md](./docs/API.md) for routes and data contracts.
- **Production deployment:** See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for Vercel, Render, Atlas, cookie, CORS, and environment-variable configuration.

## Requirements

- Node.js 20 or newer and npm.
- MongoDB 7 or a compatible MongoDB service.
- Python 3.11 or newer for the forecast service.

## Local setup

1. Copy `.env.example` to `.env` and set a long, unique `JWT_SECRET`. Keep `.env` private.
2. Start MongoDB using your local installation or MongoDB Atlas and set `MONGODB_URI`.
3. Install JavaScript dependencies from the repository root:

   ```powershell
   npm install
   ```

4. Install Python dependencies in a virtual environment:

   ```powershell
   py -m venv ml-service\.venv
   .\ml-service\.venv\Scripts\Activate.ps1
   py -m pip install -r ml-service\requirements.txt
   ```

5. In separate terminals, start the services:

   ```powershell
   npm run dev -w server
   ```

   ```powershell
   npm run dev -w client
   ```

   ```powershell
   cd ml-service
   py -m uvicorn app:app --reload --host 127.0.0.1 --port 8000
   ```

   The API is at `http://localhost:5000`, the client at `http://localhost:5173`, and the ML health check at `http://127.0.0.1:8000/health`. You can also run the client and API together from the root with `npm run dev`; the ML service remains a separate process.

6. Create an account in the web app. Upload a CSV with these required fields (common header aliases are recognized):

   ```csv
   Date,Product,Units_Sold,Price,Stock
   2025-09-01,Milk,10,25,20
   ```

   `Date`, `Product`, `Units_Sold` (or `Quantity`), and either `Price` or `Revenue` are required. Dates may use `YYYY-MM-DD` or `MM/DD/YYYY`. Category and Stock are optional; missing stock is not replaced with zero. Revenue is calculated from units × price when no revenue column/value is provided. Imported products with valid stock are added to inventory on first import; existing inventory edits are not overwritten. Uploads are limited to 5 MB.

## Checks

```powershell
npm test
npm run build
py -m unittest discover -s ml-service\tests
```

The API requires MongoDB to be running. When the ML service is unavailable, forecast requests return an explicit service error while the rest of the dashboard remains usable.

## Data and privacy

Never commit `.env` or production data. The tracked CSV files at the repository root are sample datasets. Imported transactions and inventory belong to the authenticated account and are stored in MongoDB.