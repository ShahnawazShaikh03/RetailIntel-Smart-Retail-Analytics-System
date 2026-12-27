import { Router } from "express";
import { createProduct, deleteProduct, listProducts, updateProduct } from "../controllers/productController.js";

const router = Router();

router.route("/").get(listProducts).post(createProduct);
router.route("/:id").put(updateProduct).delete(deleteProduct);

export default router;
