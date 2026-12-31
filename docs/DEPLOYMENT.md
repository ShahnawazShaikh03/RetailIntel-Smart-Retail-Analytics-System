# Production deployment

RetailIntel uses Vercel for the React client, Render for the Express API and
FastAPI forecast service, and MongoDB Atlas for persistent data. No production
credentials belong in this repository.

## Environment variables

| Variable | Service | Public/private | Configure at | Example format |
|---|---|---|---|---|
| `VITE_API_URL` | Vercel client build | Public | Vercel project environment variables; available at build time | `/api` in production; `http://localhost:5000/api` locally |
| `CLIENT_ORIGIN` | Render Express API | Public origin(s), not a secret | Render API service environment | `https://your-frontend.vercel.app,http://localhost:5173` |
| `MONGODB_URI` | Render Express API | **Private secret** | Render API service environment | `mongodb+srv://<db-user>:<password>@<cluster-host>/<database>?retryWrites=true&w=majority` |
| `JWT_SECRET` | Render Express API | **Private secret** | Render API service environment | At least 32 characters of cryptographically random text |
| `NODE_ENV` | Render Express API | Non-secret | Render API service environment | `production` |
| `PORT` | Render Express API and ML service | Platform-provided | Supplied by Render; do not hardcode | Render assigns a numeric port |
| `ML_SERVICE_URL` | Render Express API | Private service URL; not a credential | Render API service environment | `https://your-forecast-service.onrender.com` (base URL, no `/forecast`) |
| `TEST_MONGODB_URI` | Backend tests only | **Private secret** | Local test environment or CI secret store | A disposable local/CI MongoDB database URI |

The FastAPI application does not read any application-specific environment
variables. Render's `PORT` is consumed by its Uvicorn start command. The Vercel
rewrite target is the Render API service URL in `vercel.json`; update that
destination if the Render service URL changes.

For local development, the API loads `server/.env` first and the repository
root `.env` for any variables still unset; Vite reads the root `.env`. This
keeps existing server-local configuration working while matching the root
`.env.example` setup instructions.

`VITE_API_URL` is embedded in the browser bundle and must never contain a
credential or secret. The production value should be `/api`, not the Render
host. The root `.env.example` contains local-development values only.

`CLIENT_ORIGIN` is a comma-separated allowlist of exact origins (scheme and
host, with a port when applicable; no paths or trailing slash). Include the
production Vercel origin and `http://localhost:5173` if direct local browser
requests to the API are needed. Wildcard origins are rejected. Production
requires this variable to be set explicitly.

## Vercel: React client and same-origin API proxy

1. Import the repository with the **repository root** as the Vercel project
   root.
2. Use the Vite framework preset, install command `npm ci`, build command
   `npm run build -w client`, and output directory `client/dist`. These
   build/output settings are also declared in `vercel.json`.
3. Set `VITE_API_URL` to `/api` for Production (and Preview if previews should
   use the production API), then redeploy so the value is included in the
   client build.
4. `vercel.json` forwards `/api/*` to the Render API before applying the
   client-side route fallback. Browser requests and HTTP-only session cookies
   therefore stay on the Vercel origin. Keep the Render destination in that
   file in sync with the API service URL.

The same-origin proxy avoids relying on cross-site cookies between the default
`vercel.app` and `onrender.com` domains. The session cookie remains
`HttpOnly`, `Secure` in production, and `SameSite=Strict`; do not change it to
`SameSite=None` as a workaround for direct cross-site requests. Browsers may
block third-party cookies even when `SameSite=None` is set.

## Render: Express API

Create a Node web service from the repository root (the project uses npm
workspaces):

- Build command: `npm ci`
- Start command: `npm run start -w server`
- Health check path: `/api/health`

Set `NODE_ENV`, `CLIENT_ORIGIN`, `MONGODB_URI`, and `JWT_SECRET` in the API
service environment. Set `ML_SERVICE_URL` to the separate forecast service's
base URL when that service is deployed. The API listens on Render's `PORT` and
binds to `0.0.0.0`. Do not use the development command in production.

## Render: FastAPI forecasting service

Create a separate Python web service with `ml-service` as its root directory:

- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app:app --host 0.0.0.0 --port $PORT`
- Health check path: `/health`

The API calls `POST /forecast` with
`{ "history": [{ "date": "YYYY-MM-DD", "sales": 123 }], "horizon": 30 }`.
The service validates that contract and returns forecast points and evaluation
metrics. API requests time out after 10 seconds; if the ML service is down,
forecasting returns a friendly service-unavailable response without taking down
the other API features.

## MongoDB Atlas

1. Create a database user with only the permissions the application requires;
   use a unique, strong password.
2. Add the Render API's outbound IP addresses to the Atlas Network Access
   allowlist when available. Render outbound addresses can depend on the plan
   and region; verify them in Render before configuring Atlas.
3. Store the Atlas `mongodb+srv://` URI only in Render's private
   `MONGODB_URI` environment variable. Atlas SRV URIs negotiate TLS; do not
   disable TLS or put the URI in client/Vercel variables.
4. Confirm the Atlas user, database name, cluster hostname, and network access
   rule match before deploying. The API fails startup if MongoDB or the JWT
   secret is unavailable.

## Authentication and CORS behavior

Registration and login set a signed, one-day JWT in the `retailintel_token`
HTTP-only cookie. Session restoration uses `GET /api/auth/me`; browser Axios
requests include credentials. Logout clears the cookie with matching path and
security attributes. Protected routes continue to verify the JWT and scope
business data to its user.

Application-level CORS handles preflight requests and allows only the exact
origins in `CLIENT_ORIGIN`, with credentials enabled. Production browser calls
should use the Vercel `/api` proxy, making them same-origin; local Vite
development continues to call `http://localhost:5000/api`.

## Deployment checks

From the repository root:

```sh
npm ci
npm test
npm run build
python -m unittest discover -s ml-service/tests
```

Before switching production traffic, verify `/api/health` and `/health`, then
exercise registration, login, `/api/auth/me` after a page refresh, logout,
protected analytics, product CRUD, CSV import, sales analytics, and forecasting.
The backend integration test requires `TEST_MONGODB_URI` pointing to a
disposable database; never use the production database for tests.
