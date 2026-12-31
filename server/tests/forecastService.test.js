import assert from "node:assert/strict";
import test from "node:test";
import { forecastUnavailableMessage, requestForecast } from "../services/forecastService.js";

test("returns a friendly 503 when the ML service cannot be reached", async () => {
  await assert.rejects(
    requestForecast([], async () => {
      throw new TypeError("fetch failed");
    }),
    (error) => error.status === 503 && error.message === forecastUnavailableMessage
  );
});

test("returns a friendly 503 for ML service errors or invalid responses", async () => {
  const unavailableResponse = await requestForecast([], async () => ({
    ok: false,
    status: 500,
    json: async () => ({ detail: "internal traceback" })
  })).catch((error) => error);

  assert.equal(unavailableResponse.status, 503);
  assert.equal(unavailableResponse.message, forecastUnavailableMessage);

  const invalidResponse = await requestForecast([], async () => ({
    ok: true,
    status: 200,
    json: async () => { throw new SyntaxError("invalid JSON"); }
  })).catch((error) => error);

  assert.equal(invalidResponse.status, 503);
  assert.equal(invalidResponse.message, forecastUnavailableMessage);
});

test("preserves actionable validation errors from the ML service", async () => {
  await assert.rejects(
    requestForecast([], async () => ({
      ok: false,
      status: 422,
      json: async () => ({ detail: "At least two distinct dates are required" })
    })),
    (error) => error.status === 422 && error.message === "At least two distinct dates are required"
  );
});

test("posts the forecast contract to the configured ML service base URL", async () => {
  const previousUrl = process.env.ML_SERVICE_URL;
  process.env.ML_SERVICE_URL = "https://forecast.example.test/";

  try {
    const history = [{ date: "2025-01-01", sales: 42 }];
    const result = await requestForecast(history, async (url, options) => {
      assert.equal(url, "https://forecast.example.test/forecast");
      assert.equal(options.method, "POST");
      assert.equal(options.headers["content-type"], "application/json");
      assert.deepEqual(JSON.parse(options.body), { history, horizon: 30 });
      return { ok: true, json: async () => ({ forecast: [] }) };
    });

    assert.deepEqual(result, { forecast: [] });
  } finally {
    if (previousUrl === undefined) delete process.env.ML_SERVICE_URL;
    else process.env.ML_SERVICE_URL = previousUrl;
  }
});
