import { Router } from "express";

import { authenticateAdmin } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";

import {
  createParticipantController,
  getParticipantsController,
  updateParticipantController,
  deleteParticipantController,
} from "./participant.controller.js";

import {
  createParticipantSchema,
  updateParticipantSchema,
  participantListQuerySchema,
} from "./participant.schema.js";

const router = Router();

// All participant routes require Admin authentication.
router.use(authenticateAdmin);

// Create participant.
router.post(
  "/",
  validate(createParticipantSchema),
  createParticipantController,
);

// Update participant.
router.patch(
  "/:id",
  validate(updateParticipantSchema),
  updateParticipantController,
);

// Soft-delete participant.
router.delete("/:id", deleteParticipantController);

// Get participants with search, filters and pagination.
router.get(
  "/",
  validate(participantListQuerySchema, "query"),
  getParticipantsController,
);

export default router;
