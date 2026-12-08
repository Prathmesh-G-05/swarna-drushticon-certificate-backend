import { prisma } from "../../config/prisma.js";
import type { PublicCertificateType } from "./public-certificate.types.js";

// Find an active participant using mobile number.
export const findParticipantByMobile = async (mobile: string) => {
  return prisma.participant.findFirst({
    where: {
      mobile,
      isDeleted: false,
    },
    select: {
      id: true,
      name: true,
      mobile: true,
      email: true,
      category: true,
      conferenceEligible: true,
      workshopEligible: true,
      presentationTitle: true,
    },
  });
};

// Save certificate download history.
export const createCertificateDownloadLog = async (
  participantId: bigint,
  certificateType: PublicCertificateType,
) => {
  return prisma.downloadLog.create({
    data: {
      participantId,
      certificateType,
    },
  });
};
