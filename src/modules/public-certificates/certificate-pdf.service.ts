
import PDFDocument from "pdfkit";
import { existsSync } from "node:fs";
import path from "node:path";
import { AppError } from "../../utils/AppError.js";
import type { PublicCertificateType } from "./public-certificate.types.js";

const PAGE_WIDTH = 1000;
const PAGE_HEIGHT = (PAGE_WIDTH * 1373) / 2048;

const getCertificateTemplate = (
  certificateType: PublicCertificateType,
): string => {
  const fileName =
    certificateType === "CONFERENCE"
      ? "conference-template.jpg"
      : "workshop-template.jpg";

  return path.resolve(
    process.cwd(),
    "assets",
    "certificates",
    fileName,
  );
};

export const generateCertificatePdf = async (
  participantName: string,
  certificateType: PublicCertificateType,
): Promise<Buffer> => {
  const templatePath = getCertificateTemplate(certificateType);

  if (!existsSync(templatePath)) {
    throw new AppError("Certificate template not found", 500);
  }

  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];

    const doc = new PDFDocument({
      size: [PAGE_WIDTH, PAGE_HEIGHT],
      margin: 0,
      compress: true,
    });

    doc.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });

    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    doc.on("error", (error: Error) => {
      reject(error);
    });

    // Add the certificate background template.
    doc.image(templatePath, 0, 0, {
      width: PAGE_WIDTH,
      height: PAGE_HEIGHT,
    });

    // Adjust font size for longer participant names.
    const fontSize =
      participantName.length > 45
        ? 20
        : participantName.length > 30
          ? 24
          : 30;

    // Print participant name on the certificate.
    doc
      .font("Times-Bold")
      .fontSize(fontSize)
      .fillColor("#0B2A55")
      .text(participantName, 80, 325, {
        width: 840,
        align: "center",
      });

    doc.end();
  });
};
