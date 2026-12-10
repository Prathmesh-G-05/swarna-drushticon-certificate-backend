import { z } from "zod";

export const confirmParticipantImportSchema = z.object({
  batchId: z.string().regex(/^\d+$/, "Invalid import batch ID"),
});

export type ConfirmParticipantImportInput = z.infer<
  typeof confirmParticipantImportSchema
>;
