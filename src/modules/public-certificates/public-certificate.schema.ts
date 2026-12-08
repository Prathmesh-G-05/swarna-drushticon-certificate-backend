
import { z } from "zod";

const mobileSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Invalid 10-digit Indian mobile number");

export const certificateLookupSchema = z.object({
  mobile: mobileSchema,
});

export const certificateDownloadSchema = z.object({
  mobile: mobileSchema,
  certificateType: z.enum(["CONFERENCE", "WORKSHOP"], {
    message: "Certificate type must be CONFERENCE or WORKSHOP",
  }),
});

export type CertificateLookupInput = z.infer<
  typeof certificateLookupSchema
>;

export type CertificateDownloadInput = z.infer<
  typeof certificateDownloadSchema
>;
