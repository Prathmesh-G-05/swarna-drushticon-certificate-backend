import ExcelJS from "exceljs";

import { AppError } from "../../utils/AppError.js";

import {
  createImportBatch,
  createImportRows,
  findParticipantsByMobiles,
  findImportBatchById,
  confirmImportBatch,
} from "./participant-import.repository.js";

import type {
  ParsedParticipantRow,
  ImportRowStatus,
  ParticipantImportPreviewRow,
  ParticipantImportSummary,
} from "./participant-import.types.js";

type CertificateEligibility = "CONFERENCE" | "WORKSHOP";

interface SeenParticipant {
  row: ParsedParticipantRow;
  coveredCertificates: Set<CertificateEligibility>;
}

// Normalize mobile number.
const normalizeMobile = (value: string): string => {
  return value.replace(/[\s()-]/g, "");
};

// Normalize participation value.
const normalizeParticipation = (
  value: string,
): ParsedParticipantRow["participation"] | null => {
  const normalized = value.trim().toUpperCase();

  if (normalized === "CONFERENCE") return "CONFERENCE";
  if (normalized === "WORKSHOP") return "WORKSHOP";
  if (normalized === "BOTH") return "BOTH";

  return null;
};

// Convert participation into certificate eligibility.
const getCertificateEligibility = (
  participation: ParsedParticipantRow["participation"],
): CertificateEligibility[] => {
  if (participation === "BOTH") {
    return ["CONFERENCE", "WORKSHOP"];
  }

  return [participation];
};

// Check whether incoming participation adds any new eligibility.
const hasNewEligibility = (
  coveredCertificates: Set<CertificateEligibility>,
  participation: ParsedParticipantRow["participation"],
): boolean => {
  return getCertificateEligibility(participation).some(
    (certificate) => !coveredCertificates.has(certificate),
  );
};

// Add participation eligibility to the existing Set.
const addEligibility = (
  coveredCertificates: Set<CertificateEligibility>,
  participation: ParsedParticipantRow["participation"],
): void => {
  for (const certificate of getCertificateEligibility(participation)) {
    coveredCertificates.add(certificate);
  }
};

// Read Excel cell as text.
const getCellText = (row: ExcelJS.Row, column: number | undefined): string => {
  if (!column) return "";

  return String(row.getCell(column).text ?? "").trim();
};

// Generate Excel preview.
export const previewParticipantImport = async (
  buffer: Uint8Array,
  fileName: string,
  adminId: bigint,
) => {
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(
      buffer as unknown as Parameters<typeof workbook.xlsx.load>[0],
    );
  } catch {
    throw new AppError("Invalid or corrupted Excel file", 400);
  }

  const worksheet = workbook.worksheets[0];

  if (!worksheet) {
    throw new AppError("Excel worksheet not found", 400);
  }

  if (worksheet.rowCount < 2) {
    throw new AppError("Excel file contains no participant rows", 400);
  }

  // Read Excel headers.
  const headers = new Map<string, number>();

  worksheet.getRow(1).eachCell((cell, column) => {
    const header = cell.text.trim().toLowerCase();

    if (header) {
      headers.set(header, column);
    }
  });

  // Required Excel columns.
  const requiredHeaders = ["name", "mobile", "category", "participation"];

  const missingHeaders = requiredHeaders.filter(
    (header) => !headers.has(header),
  );

  if (missingHeaders.length > 0) {
    throw new AppError(
      `Missing required Excel columns: ${missingHeaders.join(", ")}`,
      400,
    );
  }

  const parsedRows: ParsedParticipantRow[] = [];

  const previewRows: ParticipantImportPreviewRow[] = [];

  const parsedRowsMap = new Map<number, ParsedParticipantRow>();

  // Read and validate Excel rows.
  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
    const row = worksheet.getRow(rowNumber);

    const name = getCellText(row, headers.get("name"));

    const mobileInput = getCellText(row, headers.get("mobile"));

    const category = getCellText(row, headers.get("category"));

    const participationInput = getCellText(row, headers.get("participation"));

    const emailInput = getCellText(row, headers.get("email"));

    const titleInput = getCellText(row, headers.get("presentation_title"));

    // Ignore completely empty rows.
    if (
      !name &&
      !mobileInput &&
      !category &&
      !participationInput &&
      !emailInput &&
      !titleInput
    ) {
      continue;
    }

    const mobile = normalizeMobile(mobileInput);

    const participation = normalizeParticipation(participationInput);

    let status: ImportRowStatus = "new";

    let message: string | null = null;

    // Validate required fields.
    if (!name || name.length < 2) {
      status = "invalid";
      message = "Valid name is required";
    } else if (!/^[6-9]\d{9}$/.test(mobile)) {
      status = "invalid";
      message = "Invalid 10-digit Indian mobile number";
    } else if (!category) {
      status = "invalid";
      message = "Category is required";
    } else if (!participation) {
      status = "invalid";
      message = "Participation must be CONFERENCE, WORKSHOP or BOTH";
    } else if (emailInput && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput)) {
      status = "invalid";
      message = "Invalid email address";
    }

    const parsed: ParsedParticipantRow = {
      rowNumber,
      name,
      mobile,
      email: emailInput || null,
      category,
      participation: participation ?? "CONFERENCE",
      presentationTitle: titleInput || null,
    };

    if (status !== "invalid") {
      parsedRows.push(parsed);
      parsedRowsMap.set(rowNumber, parsed);
    }

    previewRows.push({
      rowNumber,
      name: name || null,
      mobile: mobileInput || null,
      normalizedMobile: mobile || null,
      category: category || null,
      participation: participationInput || null,
      status,
      message,
      participantId: null,
    });
  }

  if (previewRows.length === 0) {
    throw new AppError("No participant data found in Excel file", 400);
  }

  // Find existing participants using mobile numbers.
  const mobiles = [...new Set(parsedRows.map((row) => row.mobile))];

  const existingParticipants = await findParticipantsByMobiles(mobiles);

  const existingMap = new Map(
    existingParticipants.map((participant) => [
      participant.mobile,
      participant,
    ]),
  );

  // Track duplicate mobile numbers and certificate eligibility.
  const seen = new Map<string, SeenParticipant>();

  for (const preview of previewRows) {
    if (preview.status === "invalid" || !preview.normalizedMobile) {
      continue;
    }

    const current = parsedRowsMap.get(preview.rowNumber);

    if (!current) {
      continue;
    }

    const existing = existingMap.get(current.mobile);

    // Deleted participant mobile conflict.
    if (existing?.isDeleted) {
      preview.status = "conflict";

      preview.message = "This mobile number belongs to a deleted participant";

      preview.participantId = existing.id.toString();

      continue;
    }

    // Existing participant name/category conflict.
    if (
      existing &&
      (existing.name.toLowerCase() !== current.name.toLowerCase() ||
        existing.category.toLowerCase() !== current.category.toLowerCase())
    ) {
      preview.status = "conflict";

      preview.message = "Name or category does not match existing participant";

      preview.participantId = existing.id.toString();

      continue;
    }

    const previous = seen.get(current.mobile);

    if (previous) {
      // Same mobile but different name/category.
      if (
        previous.row.name.toLowerCase() !== current.name.toLowerCase() ||
        previous.row.category.toLowerCase() !== current.category.toLowerCase()
      ) {
        preview.status = "conflict";

        preview.message = "Same mobile has different name or category";

        continue;
      }

      // Check whether this row adds a new certificate eligibility.
      if (
        hasNewEligibility(previous.coveredCertificates, current.participation)
      ) {
        preview.status = "merge_candidate";

        preview.message = "Certificate eligibility will be merged";

        addEligibility(previous.coveredCertificates, current.participation);
      } else {
        preview.status = "duplicate";

        preview.message = "Duplicate mobile and participation row";
      }
    } else {
      // First valid row for this mobile.
      const coveredCertificates = new Set<CertificateEligibility>();

      // Include eligibility already present in the database.
      if (existing?.conferenceEligible) {
        coveredCertificates.add("CONFERENCE");
      }

      if (existing?.workshopEligible) {
        coveredCertificates.add("WORKSHOP");
      }

      addEligibility(coveredCertificates, current.participation);

      seen.set(current.mobile, {
        row: current,
        coveredCertificates,
      });

      if (existing) {
        preview.status = "merge_candidate";

        preview.message = "Will merge with existing participant";

        preview.participantId = existing.id.toString();
      }
    }
  }

  // Calculate preview summary.
  const summary: ParticipantImportSummary = {
    totalRows: previewRows.length,

    newRows: previewRows.filter((row) => row.status === "new").length,

    mergeCandidates: previewRows.filter(
      (row) => row.status === "merge_candidate",
    ).length,

    conflicts: previewRows.filter((row) => row.status === "conflict").length,

    duplicates: previewRows.filter((row) => row.status === "duplicate").length,

    invalidRows: previewRows.filter((row) => row.status === "invalid").length,
  };

  // Create import batch.
  const batch = await createImportBatch(fileName, adminId, previewRows.length);

  // Save preview rows in database.
  await createImportRows(
    batch.id,
    previewRows.map((preview) => {
      const parsed = parsedRowsMap.get(preview.rowNumber);

      return {
        rowNumber: preview.rowNumber,

        rawData: parsed ?? {
          rowNumber: preview.rowNumber,
          name: preview.name,
          mobile: preview.normalizedMobile,
          category: preview.category,
          participation: preview.participation,
        },

        normalizedMobile: preview.normalizedMobile,

        status: preview.status,

        message: preview.message,
      };
    }),
  );

  return {
    batchId: batch.id.toString(),
    fileName,
    summary,
    rows: previewRows,
  };
};

// Confirm and import participants.
export const confirmParticipantImport = async (
  batchId: bigint,
  adminId: bigint,
) => {
  const batch = await findImportBatchById(batchId, adminId);

  if (!batch) {
    throw new AppError("Import batch not found", 404);
  }

  if (batch.status !== "PENDING") {
    throw new AppError("This import batch has already been processed", 409);
  }

  // Select rows eligible for import.
  const validRows = batch.rows.filter(
    (row) => row.status === "new" || row.status === "merge_candidate",
  );

  // Count invalid and duplicate rows.
  const skippedRows = batch.rows.filter(
    (row) => row.status === "invalid" || row.status === "duplicate",
  ).length;

  // Count preview conflicts.
  const conflictRows = batch.rows.filter(
    (row) => row.status === "conflict",
  ).length;

  // Group rows by normalized mobile number.
  const groupsMap = new Map<string, ParsedParticipantRow[]>();

  for (const row of validRows) {
    if (
      !row.rawData ||
      typeof row.rawData !== "object" ||
      Array.isArray(row.rawData)
    ) {
      throw new AppError(
        `Invalid stored import data at row ${row.rowNumber}`,
        400,
      );
    }

    if (!row.normalizedMobile) {
      throw new AppError(
        `Missing normalized mobile at row ${row.rowNumber}`,
        400,
      );
    }

    const parsed = row.rawData as unknown as ParsedParticipantRow;

    if (parsed.mobile !== row.normalizedMobile) {
      throw new AppError(
        `Mobile number mismatch at Excel row ${row.rowNumber}`,
        400,
      );
    }

    const mobile = row.normalizedMobile;

    const group = groupsMap.get(mobile) ?? [];

    group.push({
      ...parsed,
      mobile,
    });

    groupsMap.set(mobile, group);
  }

  const groups = Array.from(groupsMap.entries()).map(([mobile, rows]) => ({
    mobile,
    rows,
  }));

  try {
    const result = await confirmImportBatch(
      batchId,
      adminId,
      groups,
      skippedRows,
      conflictRows,
    );

    return {
      batchId: result.id.toString(),

      status: result.status,

      totalRows: result.totalRows,

      importedRows: result.importedRows,

      mergedRows: result.mergedRows,

      skippedRows: result.skippedRows,

      conflictRows: result.conflictRows,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "Import batch not found") {
      throw new AppError(error.message, 404);
    }

    if (
      error instanceof Error &&
      error.message === "This import batch has already been processed"
    ) {
      throw new AppError(error.message, 409);
    }

    throw error;
  }
};
