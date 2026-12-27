import { Router } from "express";
import multer from "multer";
import { importCsv, listUploads } from "../controllers/uploadController.js";
import { AppError } from "../utils/AppError.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    if (!file.originalname.toLowerCase().endsWith(".csv")) {
      callback(new AppError(400, "Only CSV files are accepted"));
      return;
    }
    callback(null, true);
  }
});

router.get("/", listUploads);
router.post("/", upload.single("file"), importCsv);

export default router;
