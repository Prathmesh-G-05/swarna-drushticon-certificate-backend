import type { RequestHandler } from "express";
import { sendSuccess } from "../../utils/response.js";
import {
  lookupParticipantCertificates,
  downloadParticipantCertificate,
} from "./public-certificate.service.js";
import type {
  CertificateLookupInput,
  CertificateDownloadInput,
} from "./public-certificate.types.js";

// Lookup participant and available certificates.
export const lookupCertificateController: RequestHandler = async (
  _req,
  res,
) => {
  const input = res.locals.validated.query as CertificateLookupInput;

  const result = await lookupParticipantCertificates(input.mobile);

  return sendSuccess(res, {
    message: "Participant certificates fetched successfully",
    data: result,
  });
};

// Generate and download participant certificate.
export const downloadCertificateController: RequestHandler = async (
  _req,
  res,
) => {
  const input = res.locals.validated.body as CertificateDownloadInput;

  const result = await downloadParticipantCertificate(
    input.mobile,
    input.certificateType,
  );

  const fileName = `${input.certificateType.toLowerCase()}-certificate-${input.mobile}.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
  res.setHeader("Content-Length", result.pdfBuffer.length);
  res.setHeader("Cache-Control", "no-store");

  return res.status(200).send(result.pdfBuffer);
};
