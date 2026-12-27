import assert from "node:assert/strict";
import test from "node:test";
import { errorHandler } from "../middleware/errorHandler.js";
import { AppError } from "../utils/AppError.js";

test("preserves friendly operational service errors with 5xx statuses", () => {
  const response = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };

  errorHandler(new AppError(503, "Forecasting service currently unavailable"), {}, response, () => {});

  assert.equal(response.statusCode, 503);
  assert.equal(response.body.error, "Forecasting service currently unavailable");
});
