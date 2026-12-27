import { Upload } from "../models/Upload.js";
import { importSalesCsv } from "../services/csvImportService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const importCsv = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError(400, "Choose a CSV file to upload");
  }
  const report = await importSalesCsv({
    userId: req.userId,
    filename: req.file.originalname,
    buffer: req.file.buffer
  });
  report.status = report.upload.status;
  res.status(201).json(report);
});

export const listUploads = asyncHandler(async (req, res) => {
  const uploads = await Upload.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(50).lean();
  res.json({ uploads });
});
