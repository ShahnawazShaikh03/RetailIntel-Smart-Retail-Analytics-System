import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import helmet from "helmet";
import { fileURLToPath } from "node:url";
import { connectDatabase } from "./config/db.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requireAuth } from "./middleware/requireAuth.js";
import authRoutes from "./routes/authRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import salesRoutes from "./routes/salesRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";

dotenv.config();
dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const app = express();
const port = Number(process.env.PORT) || 5000;
const clientOriginsSetting = process.env.CLIENT_ORIGIN
  || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173");
const clientOrigins = clientOriginsSetting.split(",").map((origin) => origin.trim()).filter(Boolean);

if (clientOrigins.length === 0 || clientOrigins.includes("*")) {
  throw new Error("CLIENT_ORIGIN must list one or more explicit frontend origins");
}

for (const origin of clientOrigins) {
  const parsedOrigin = new URL(origin);
  if (!["http:", "https:"].includes(parsedOrigin.protocol) || parsedOrigin.origin !== origin) {
    throw new Error(`Invalid CLIENT_ORIGIN value: ${origin}`);
  }
}

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    callback(null, Boolean(origin) && clientOrigins.includes(origin));
  },
  credentials: true
}));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/analytics", requireAuth, analyticsRoutes);
app.use("/api/products", requireAuth, productRoutes);
app.use("/api/sales", requireAuth, salesRoutes);
app.use("/api/uploads", requireAuth, uploadRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

try {
  await connectDatabase();
  app.listen(port, "0.0.0.0", () => console.log(`RetailIntel API listening on port ${port}`));
} catch (error) {
  console.error("API startup failed:", error);
  process.exitCode = 1;
}
