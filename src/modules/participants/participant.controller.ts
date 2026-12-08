import type { RequestHandler } from "express";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../utils/AppError.js";

import {
  createParticipantService,
  updateParticipantService,
  deleteParticipantService,
} from "./participant.service.js";
import { getParticipantsService } from "./participant.service.js";
import type {
  CreateParticipantInput,
  UpdateParticipantInput,
} from "./participant.types.js";

// Validate and convert participant ID.
const getParticipantId = (id: string | string[] | undefined): bigint => {
  if (typeof id !== "string" || !/^\d+$/.test(id)) {
    throw new AppError("Invalid participant ID", 400);
  }

  return BigInt(id);
};

// Create participant.
export const createParticipantController: RequestHandler = async (
  _req,
  res,
) => {
  const input = res.locals.validated.body as CreateParticipantInput;

  const participant = await createParticipantService(input);

  return sendSuccess(res, {
    message: "Participant created successfully",
    data: { participant },
    statusCode: 201,
  });
};

// Update participant.
export const updateParticipantController: RequestHandler = async (req, res) => {
  const id = getParticipantId(req.params.id);

  const input = res.locals.validated.body as UpdateParticipantInput;

  const participant = await updateParticipantService(id, input);

  return sendSuccess(res, {
    message: "Participant updated successfully",
    data: { participant },
  });
};

// Soft-delete participant.
export const deleteParticipantController: RequestHandler = async (req, res) => {
  const id = getParticipantId(req.params.id);

  const participant = await deleteParticipantService(id);

  return sendSuccess(res, {
    message: "Participant deleted successfully",
    data: { participant },
  });
};
export const getParticipantsController: RequestHandler = async (_req, res) => {
  const query = res.locals.validated.query;

  const result = await getParticipantsService(query);

  return sendSuccess(res, {
    message: "Participants fetched successfully",
    data: result,
  });
};
