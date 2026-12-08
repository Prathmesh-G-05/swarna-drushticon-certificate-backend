import { AppError } from "../../utils/AppError.js";
import { findParticipantByMobile } from "./public-certificate.repository.js";
import type {
  CertificateLookupResult,
  CertificateParticipant,
} from "./public-certificate.types.js";

import {
  createCertificateDownloadLog,
} from "./public-certificate.repository.js";

import {
  generateCertificatePdf,
} from "./certificate-pdf.service.js";
// Find participant and check certificate eligibility.
export const lookupParticipantCertificates = async (
  mobile: string,
): Promise<CertificateLookupResult> => {
  const participant = await findParticipantByMobile(mobile);

  if (!participant) {
    throw new AppError("No participant found with this mobile number", 404);
  }

  if (!participant.conferenceEligible && !participant.workshopEligible) {
    throw new AppError(
      "No certificates are available for this participant",
      404,
    );
  }

  return {
    participantName: participant.name,
    eligibleCertificates: {
      conference: participant.conferenceEligible,
      workshop: participant.workshopEligible,
    },
  };
};

// Validate participant eligibility for a specific certificate.
export const getEligibleParticipantForCertificate = async (
  mobile: string,
  certificateType: "CONFERENCE" | "WORKSHOP",
): Promise<CertificateParticipant> => {
  const participant = await findParticipantByMobile(mobile);

  if (!participant) {
    throw new AppError("No participant found with this mobile number", 404);
  }

  const isEligible =
    certificateType === "CONFERENCE"
      ? participant.conferenceEligible
      : participant.workshopEligible;

  if (!isEligible) {
    throw new AppError("You are not eligible for this certificate", 403);
  }

  return participant;
};


export const downloadParticipantCertificate = async (
  mobile: string,
  certificateType: "CONFERENCE" | "WORKSHOP",
) => {
  // Step 1: Check participant and certificate eligibility.
  const participant = await getEligibleParticipantForCertificate(
    mobile,
    certificateType,
  );

  // Step 2: Generate PDF in memory.
  const pdfBuffer = await generateCertificatePdf(
    participant.name,
    certificateType,
  );

  // Step 3: Save download history in database.
  await createCertificateDownloadLog(
    participant.id,
    certificateType,
  );

  // Step 4: Return PDF buffer to controller.
  return {
    participantName: participant.name,
    certificateType,
    pdfBuffer,
  };
};
