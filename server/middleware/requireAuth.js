import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { authCookieName } from "../utils/auth.js";
import { AppError } from "../utils/AppError.js";

export function requireAuth(req, res, next) {
  const token = req.cookies[authCookieName];
  if (!token) {
    return next(new AppError(401, "Authentication required"));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!mongoose.isValidObjectId(payload.sub)) {
      return next(new AppError(401, "Invalid authentication token"));
    }
    req.userId = new mongoose.Types.ObjectId(payload.sub);
    return next();
  } catch {
    return next(new AppError(401, "Invalid or expired authentication token"));
  }
}
