import type { RequestHandler } from "express";

import { AppError } from "../../utils/AppError.js";
import { sendSuccess } from "../../utils/response.js";

import {
  previewParticipantImport,
  confirmParticipantImport,
} from "./participant-import.service.js";

export const previewParticipantImportController: RequestHandler = async (
  req,
  res,
) => {
  if (!req.file) {
    throw new AppError("Please upload an Excel file", 400);
  }

  const adminId = res.locals.adminId;

  if (!adminId || !/^\d+$/.test(adminId)) {
    throw new AppError("Invalid Admin session", 401);
  }

  const result = await previewParticipantImport(
    req.file.buffer,
    req.file.originalname,
    BigInt(adminId),
  );

  return sendSuccess(res, {
    message: "Excel preview generated successfully",
    data: result,
    statusCode: 201,
  });
};

export const confirmParticipantImportController: RequestHandler = async (
  _req,
  res,
) => {
  const params = res.locals.validated.params as {
    batchId: string;
  };

  const adminId = res.locals.adminId;

  if (!adminId || !/^\d+$/.test(adminId)) {
    throw new AppError("Invalid Admin session", 401);
  }

  const result = await confirmParticipantImport(
    BigInt(params.batchId),
    BigInt(adminId),
  );

  return sendSuccess(res, {
    message: "Participant import completed successfully",
    data: result,
  });
};
