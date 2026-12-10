import { prisma } from "../../config/prisma.js";
import type {
  CreateParticipantInput,
  UpdateParticipantInput,
} from "./participant.types.js";
import type { Prisma } from "../../generated/prisma/client.js";
// Find participant by mobile number.
// Includes deleted participants to prevent mobile number reuse.
export const findParticipantByMobile = async (mobile: string) => {
  return prisma.participant.findUnique({
    where: { mobile },
  });
};

// Find an active participant by ID.
export const findParticipantById = async (id: bigint) => {
  return prisma.participant.findFirst({
    where: {
      id,
      isDeleted: false,
    },
  });
};

// Create a new participant.
export const createParticipant = async (input: CreateParticipantInput) => {
  return prisma.participant.create({
    data: {
      name: input.name,
      mobile: input.mobile,
      email: input.email ?? null,
      category: input.category,
      conferenceEligible: input.conferenceEligible,
      workshopEligible: input.workshopEligible,
      presentationTitle: input.presentationTitle ?? null,
    },
  });
};

// Update an existing active participant.
export const updateParticipant = async (
  id: bigint,
  input: UpdateParticipantInput,
) => {
  return prisma.participant.update({
    where: { id },
    data: input,
  });
};

// Soft-delete a participant.
export const softDeleteParticipant = async (id: bigint) => {
  return prisma.participant.update({
    where: { id },
    data: { isDeleted: true },
  });
};

export interface FindParticipantsParams {
  page: number;
  limit: number;
  search?: string;
  category?: string;
  certificateType?: "CONFERENCE" | "WORKSHOP";
}

export const findParticipants = async (
  params: FindParticipantsParams,
) => {
  const { page, limit, search, category, certificateType } = params;

  const where: Prisma.ParticipantWhereInput = {
    isDeleted: false,

    ...(search && {
      OR: [
        { name: { contains: search } },
        { mobile: { contains: search } },
        { email: { contains: search } },
      ],
    }),

    ...(category && { category }),

    ...(certificateType === "CONFERENCE" && {
      conferenceEligible: true,
    }),

    ...(certificateType === "WORKSHOP" && {
      workshopEligible: true,
    }),
  };

  const skip = (page - 1) * limit;

  const [participants, total] = await Promise.all([
    prisma.participant.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),

    prisma.participant.count({ where }),
  ]);

  return {
    participants,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};


export const getParticipantStatistics = async () => {
  const activeParticipants = {
    isDeleted: false,
  };

  const [totalMembers, conferenceEligible, workshopEligible] =
    await Promise.all([
      prisma.participant.count({
        where: activeParticipants,
      }),
      prisma.participant.count({
        where: {
          ...activeParticipants,
          conferenceEligible: true,
        },
      }),
      prisma.participant.count({
        where: {
          ...activeParticipants,
          workshopEligible: true,
        },
      }),
    ]);

  return {
    totalMembers,
    conferenceEligible,
    workshopEligible,
  };
};
