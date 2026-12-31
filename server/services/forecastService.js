import { AppError } from "../utils/AppError.js";

export const forecastUnavailableMessage = "Forecasting service currently unavailable";

export async function requestForecast(history, fetchImplementation = fetch) {
  const mlServiceUrl = (process.env.ML_SERVICE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
  let response;
  try {
    response = await fetchImplementation(
      `${mlServiceUrl}/forecast`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ history, horizon: 30 }),
        signal: AbortSignal.timeout(10000)
      }
    );
  } catch {
    throw new AppError(503, forecastUnavailableMessage);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AppError(503, forecastUnavailableMessage);
  }

  if (!response.ok) {
    if (response.status === 422) {
      throw new AppError(422, payload.detail || "Forecast request could not be processed");
    }
    throw new AppError(503, forecastUnavailableMessage);
  }

  return payload;
}
