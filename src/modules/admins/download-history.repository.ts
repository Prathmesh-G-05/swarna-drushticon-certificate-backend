
import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";

export interface FindDownloadHistoryParams {
  page: number;
  limit: number;
  search?: string;
  certificateType?: "CONFERENCE" | "WORKSHOP";
}

export const findDownloadHistory = async (
  params: FindDownloadHistoryParams,
) => {
  const { page, limit, search, certificateType } = params;

  const where: Prisma.DownloadLogWhereInput = {
    ...(certificateType && { certificateType }),

    ...(search && {
      participant: {
        is: {
          OR: [
            { name: { contains: search } },
            { mobile: { contains: search } },
            { email: { contains: search } },
          ],
        },
      },
    }),
  };

  const skip = (page - 1) * limit;

  const [downloadLogs, total] = await Promise.all([
    prisma.downloadLog.findMany({
      where,
      skip,
      take: limit,
      include: {
        participant: {
          select: {
            id: true,
            name: true,
            mobile: true,
            email: true,
            category: true,
          },
        },
      },
      orderBy: {
        downloadedAt: "desc",
      },
    }),

    prisma.downloadLog.count({ where }),
  ]);

  return {
    downloadLogs,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};
