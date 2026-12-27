import mongoose from "mongoose";

const uploadSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    filename: { type: String, required: true, maxlength: 255 },
    checksum: { type: String, required: true, maxlength: 64 },
    status: { type: String, enum: ["completed", "completed_with_errors", "failed"], required: true },
    totalRows: { type: Number, required: true, min: 0 },
    importedRows: { type: Number, required: true, min: 0 },
    duplicateRows: { type: Number, required: true, min: 0 },
    rowErrors: [{ row: Number, message: String }],
    warnings: [{ row: Number, message: String }],
    mappedColumns: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

uploadSchema.index({ userId: 1, checksum: 1 });

export const Upload = mongoose.model("Upload", uploadSchema);
