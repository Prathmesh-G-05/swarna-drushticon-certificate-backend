import { z } from "zod";

const participantFields = {
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(150, "Name cannot exceed 150 characters"),

  mobile: z
    .string()
    .trim()
    .regex(
      /^[6-9]\d{9}$/,
      "Please enter a valid 10-digit Indian mobile number",
    ),

  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(150, "Email cannot exceed 150 characters")
    .nullable()
    .optional(),

  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .max(100, "Category cannot exceed 100 characters"),

  conferenceEligible: z.boolean(),

  workshopEligible: z.boolean(),

  presentationTitle: z
    .string()
    .trim()
    .max(255, "Presentation title cannot exceed 255 characters")
    .nullable()
    .optional(),
};

export const createParticipantSchema = z
  .object(participantFields)
  .refine((data) => data.conferenceEligible || data.workshopEligible, {
    message: "At least one certificate must be selected",
    path: ["conferenceEligible"],
  });

export const updateParticipantSchema = z
  .object(participantFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required for update",
  });

export const participantListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().max(150).optional(),

  category: z.string().trim().max(100).optional(),

  certificateType: z.enum(["CONFERENCE", "WORKSHOP"]).optional(),
});
