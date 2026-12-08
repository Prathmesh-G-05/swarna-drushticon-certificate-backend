import multer from "multer";
import path from "node:path";
import { AppError } from "../utils/AppError.js";

const storage = multer.memoryStorage();

const fileFilter: multer.Options["fileFilter"] = (_req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();

  if (extension !== ".xlsx") {
    return callback(new AppError("Only .xlsx Excel files are allowed", 400));
  }

  callback(null, true);
};

export const uploadExcel = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
}).single("file");
