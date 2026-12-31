import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { connectDatabase } from "./config/db.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requireAuth } from "./middleware/requireAuth.js";
import authRoutes from "./routes/authRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import salesRoutes from "./routes/salesRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";

const app = express();
const port = Number(process.env.PORT) || 5000;

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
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
  app.listen(port, () => console.log(`RetailIntel API listening on port ${port}`));
} catch (error) {
  console.error("API startup failed:", error);
  process.exitCode = 1;
}
