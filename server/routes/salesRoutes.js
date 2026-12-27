import { Router } from "express";
import { listSales } from "../controllers/salesController.js";

const router = Router();
router.get("/", listSales);
export default router;
