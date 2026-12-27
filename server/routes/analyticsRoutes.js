import { Router } from "express";
import { analytics, dashboard, forecast, insights, overview } from "../controllers/analyticsController.js";

const router = Router();
router.get("/overview", overview);
router.get("/dashboard", dashboard);
router.get("/sales", analytics);
router.get("/insights", insights);
router.get("/forecast", forecast);
export default router;
