import mongoose from "mongoose";
import multer from "multer";
import { AppError } from "../utils/AppError.js";

export function notFoundHandler(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.path}`));
}

export function errorHandler(error, req, res, next) {
  let status = error.status || 500;
  let message = error.message || "Internal server error";
  let details = error.details;

  if (error instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = "Validation failed";
    details = Object.values(error.errors).map((entry) => entry.message);
  } else if (error instanceof mongoose.Error.CastError) {
    status = 400;
    message = "Invalid identifier";
  } else if (error.code === 11000) {
    status = 409;
    message = "A record with that value already exists";
  } else if (error instanceof multer.MulterError) {
    status = 400;
    message = error.code === "LIMIT_FILE_SIZE" ? "CSV file exceeds the 5 MB limit" : error.message;
  } else if (error.type === "entity.parse.failed") {
    status = 400;
    message = "Request body contains invalid JSON";
  }

  if (status >= 500 && !error.isOperational) {
    console.error(error);
    message = "Internal server error";
  }

  res.status(status).json({ error: message, ...(details ? { details } : {}) });
}
