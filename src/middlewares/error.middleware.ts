import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { AppError } from "../utils/AppError.js";
import { env } from "../config/env.js";

export const errorMiddleware: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next,
) => {
  let statusCode = 500;
  let message = "Internal server error";

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      statusCode = 413;
      message = "Uploaded file exceeds the maximum allowed size";
    } else {
      statusCode = 400;
      message = "Invalid file upload";
    }
  }

  if (env.NODE_ENV !== "production") {
    console.error(error);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(env.NODE_ENV !== "production" && {
      stack: error instanceof Error ? error.stack : undefined,
    }),
  });
};
