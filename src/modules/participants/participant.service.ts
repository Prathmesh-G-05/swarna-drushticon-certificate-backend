import { AppError } from "../../utils/AppError.js";
import {
  createParticipant,
  findParticipantById,
  findParticipantByMobile,
  findParticipants,
  softDeleteParticipant,
  getParticipantStatistics,
  updateParticipant,
} from "./participant.repository.js";
import type {
  CreateParticipantInput,
  Participant,
  UpdateParticipantInput,
} from "./participant.types.js";

const formatParticipant = (participant: {
  id: bigint;
  name: string;
  mobile: string;
  email: string | null;
  category: string;
  conferenceEligible: boolean;
  workshopEligible: boolean;
  presentationTitle: string | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}): Participant => ({
  ...participant,
  id: participant.id.toString(),
});

export const createParticipantService = async (
  input: CreateParticipantInput,
): Promise<Participant> => {
  const existingParticipant = await findParticipantByMobile(input.mobile);

  if (existingParticipant) {
    if (existingParticipant.isDeleted) {
      throw new AppError(
        "This mobile number belongs to a deleted participant",
        409,
      );
    }

    throw new AppError(
      "A participant with this mobile number already exists",
      409,
    );
  }

  const participant = await createParticipant(input);

  return formatParticipant(participant);
};

export const updateParticipantService = async (
  id: bigint,
  input: UpdateParticipantInput,
): Promise<Participant> => {
  const existingParticipant = await findParticipantById(id);

  if (!existingParticipant) {
    throw new AppError("Participant not found", 404);
  }

  if (input.mobile && input.mobile !== existingParticipant.mobile) {
    const mobileOwner = await findParticipantByMobile(input.mobile);

    if (mobileOwner) {
      if (mobileOwner.isDeleted) {
        throw new AppError(
          "This mobile number belongs to a deleted participant",
          409,
        );
      }

      throw new AppError(
        "This mobile number is already assigned to another participant",
        409,
      );
    }
  }

  const conferenceEligible =
    input.conferenceEligible ?? existingParticipant.conferenceEligible;

  const workshopEligible =
    input.workshopEligible ?? existingParticipant.workshopEligible;

  if (!conferenceEligible && !workshopEligible) {
    throw new AppError("At least one certificate must be selected", 400);
  }

  const participant = await updateParticipant(id, input);

  return formatParticipant(participant);
};

export const deleteParticipantService = async (
  id: bigint,
): Promise<Participant> => {
  const existingParticipant = await findParticipantById(id);

  if (!existingParticipant) {
    throw new AppError("Participant not found", 404);
  }

  const participant = await softDeleteParticipant(id);

  return formatParticipant(participant);
};

export interface GetParticipantsInput {
  page: number;
  limit: number;
  search?: string;
  category?: string;
  certificateType?: "CONFERENCE" | "WORKSHOP";
}

export const getParticipantsService = async (input: GetParticipantsInput) => {
  const [result, statistics] = await Promise.all([
    findParticipants(input),
    getParticipantStatistics(),
  ]);

  return {
    participants: result.participants.map(formatParticipant),
    pagination: {
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      hasNextPage: result.page < result.totalPages,
      hasPreviousPage: result.page > 1,
    },
    statistics,
  };
};
