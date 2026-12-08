import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";

import type {
  ParsedParticipantRow,
  ImportRowStatus,
} from "./participant-import.types.js";

// Find existing participants using mobile numbers.
export const findParticipantsByMobiles = async (mobiles: string[]) => {
  if (mobiles.length === 0) {
    return [];
  }

  return prisma.participant.findMany({
    where: {
      mobile: { in: mobiles },
    },
    select: {
      id: true,
      name: true,
      mobile: true,
      category: true,
      conferenceEligible: true,
      workshopEligible: true,
      isDeleted: true,
    },
  });
};

// Create import batch.
export const createImportBatch = async (
  fileName: string,
  adminId: bigint,
  totalRows: number,
) => {
  return prisma.importBatch.create({
    data: {
      fileName,
      uploadedByAdminId: adminId,
      totalRows,
      status: "PENDING",
    },
  });
};

// Import row input.
interface ImportRowInput {
  rowNumber: number;
  rawData: ParsedParticipantRow | Record<string, unknown>;
  normalizedMobile: string | null;
  status: ImportRowStatus;
  message: string | null;
}

// Save preview rows.
export const createImportRows = async (
  batchId: bigint,
  rows: ImportRowInput[],
) => {
  if (rows.length === 0) {
    return { count: 0 };
  }

  return prisma.importRow.createMany({
    data: rows.map((row) => ({
      batchId,
      rowNumber: row.rowNumber,
      rawData: row.rawData as Prisma.InputJsonValue,
      normalizedMobile: row.normalizedMobile,
      status: row.status,
      message: row.message,
    })),
  });
};

// Find import batch belonging to the logged-in Admin.
export const findImportBatchById = async (batchId: bigint, adminId: bigint) => {
  return prisma.importBatch.findFirst({
    where: {
      id: batchId,
      uploadedByAdminId: adminId,
    },
    include: {
      rows: {
        orderBy: {
          rowNumber: "asc",
        },
      },
    },
  });
};

// Import group.
export interface ConfirmImportGroup {
  mobile: string;
  rows: ParsedParticipantRow[];
}

// Confirm and import participants transactionally.
export const confirmImportBatch = async (
  batchId: bigint,
  adminId: bigint,
  groups: ConfirmImportGroup[],
  skippedRows: number,
  conflictRows: number,
) => {
  return prisma.$transaction(async (tx) => {
    // Atomically claim the pending batch.
    // Only one confirmation request can process this batch.
    const claim = await tx.importBatch.updateMany({
      where: {
        id: batchId,
        uploadedByAdminId: adminId,
        status: "PENDING",
      },
      data: {
        status: "PROCESSING",
      },
    });

    if (claim.count === 0) {
      const existingBatch = await tx.importBatch.findFirst({
        where: {
          id: batchId,
          uploadedByAdminId: adminId,
        },
        select: {
          id: true,
          status: true,
        },
      });

      if (!existingBatch) {
        throw new Error("Import batch not found");
      }

      throw new Error("This import batch has already been processed");
    }

    let importedRows = 0;
    let mergedRows = 0;
    let actualConflicts = conflictRows;

    // Process each mobile number group.
    for (const group of groups) {
      const firstRow = group.rows[0];

      if (!firstRow) {
        continue;
      }

      // Check whether participant already exists.
      const existing = await tx.participant.findUnique({
        where: {
          mobile: group.mobile,
        },
      });

      // Deleted participant cannot be reused.
      if (existing?.isDeleted) {
        actualConflicts += group.rows.length;

        await tx.importRow.updateMany({
          where: {
            batchId,
            normalizedMobile: group.mobile,
            status: {
              in: ["new", "merge_candidate"],
            },
          },
          data: {
            status: "conflict",
            message: "This mobile number belongs to a deleted participant",
          },
        });

        continue;
      }

      // Validate existing participant details.
      if (
        existing &&
        (existing.name.toLowerCase() !== firstRow.name.toLowerCase() ||
          existing.category.toLowerCase() !== firstRow.category.toLowerCase())
      ) {
        actualConflicts += group.rows.length;

        await tx.importRow.updateMany({
          where: {
            batchId,
            normalizedMobile: group.mobile,
            status: {
              in: ["new", "merge_candidate"],
            },
          },
          data: {
            status: "conflict",
            message: "Name or category does not match the existing participant",
          },
        });

        continue;
      }

      // Calculate certificate eligibility.
      const conferenceFromExcel = group.rows.some(
        (row) =>
          row.participation === "CONFERENCE" || row.participation === "BOTH",
      );

      const workshopFromExcel = group.rows.some(
        (row) =>
          row.participation === "WORKSHOP" || row.participation === "BOTH",
      );

      let participantId: bigint;

      if (existing) {
        // Merge certificate eligibility with existing participant.
        const updated = await tx.participant.update({
          where: {
            id: existing.id,
          },
          data: {
            conferenceEligible:
              existing.conferenceEligible || conferenceFromExcel,

            workshopEligible: existing.workshopEligible || workshopFromExcel,

            email: firstRow.email ?? undefined,

            presentationTitle: firstRow.presentationTitle ?? undefined,
          },
        });

        participantId = updated.id;

        mergedRows += group.rows.length;
      } else {
        // Create a new participant.
        const created = await tx.participant.create({
          data: {
            name: firstRow.name,
            mobile: group.mobile,
            email: firstRow.email,
            category: firstRow.category,

            conferenceEligible: conferenceFromExcel,

            workshopEligible: workshopFromExcel,

            presentationTitle: firstRow.presentationTitle,
          },
        });

        participantId = created.id;

        importedRows += 1;

        // Additional rows were merged into this participant.
        mergedRows += Math.max(0, group.rows.length - 1);
      }

      // Update import history rows.
      await tx.importRow.updateMany({
        where: {
          batchId,
          normalizedMobile: group.mobile,
          status: {
            in: ["new", "merge_candidate"],
          },
        },
        data: {
          participantId,

          status: existing ? "merged" : "imported",

          message: existing
            ? "Merged with existing participant"
            : "Participant imported successfully",
        },
      });
    }

    // Complete import batch.
    const finalBatch = await tx.importBatch.update({
      where: {
        id: batchId,
      },
      data: {
        importedRows,
        mergedRows,
        skippedRows,
        conflictRows: actualConflicts,
        status: "COMPLETED",
      },
    });

    return finalBatch;
  });
};
