import { Router } from "express";

import { authenticateAdmin } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";
import { uploadExcel } from "../../middlewares/upload.middleware.js";

import {
  previewParticipantImportController,
  confirmParticipantImportController,
} from "./participant-import.controller.js";

import { confirmParticipantImportSchema } from "./participant-import.schema.js";

const router = Router();

// All import APIs require Admin authentication.
router.use(authenticateAdmin);

// Upload Excel and generate preview.
router.post("/preview", uploadExcel, previewParticipantImportController);

// Confirm preview and import participants.
router.post(
  "/:batchId/confirm",
  validate(confirmParticipantImportSchema, "params"),
  confirmParticipantImportController,
);

export default router;
