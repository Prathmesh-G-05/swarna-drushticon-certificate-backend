export type ParticipationType = "CONFERENCE" | "WORKSHOP" | "BOTH";

export type ImportRowStatus =
  | "new"
  | "merge_candidate"
  | "conflict"
  | "duplicate"
  | "invalid";

export interface ParsedParticipantRow {
  rowNumber: number;
  name: string;
  mobile: string;
  email: string | null;
  category: string;
  participation: ParticipationType;
  presentationTitle: string | null;
}

export interface ParticipantImportPreviewRow {
  rowNumber: number;
  name: string | null;
  mobile: string | null;
  normalizedMobile: string | null;
  category: string | null;
  participation: string | null;
  status: ImportRowStatus;
  message: string | null;
  participantId: string | null;
}

export interface ParticipantImportSummary {
  totalRows: number;
  newRows: number;
  mergeCandidates: number;
  conflicts: number;
  duplicates: number;
  invalidRows: number;
}

export interface ParticipantImportPreview {
  batchId: string;
  fileName: string;
  summary: ParticipantImportSummary;
  rows: ParticipantImportPreviewRow[];
}
