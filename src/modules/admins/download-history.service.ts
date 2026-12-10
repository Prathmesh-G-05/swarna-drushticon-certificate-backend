import {
  findDownloadHistory,
  type FindDownloadHistoryParams,
} from "./download-history.repository.js";

export const getDownloadHistoryService = async (
  input: FindDownloadHistoryParams,
) => {
  const result = await findDownloadHistory(input);

  return {
    downloadLogs: result.downloadLogs.map((log) => ({
      id: log.id.toString(),
      participantId: log.participantId.toString(),
      certificateType: log.certificateType,
      downloadedAt: log.downloadedAt,
      participant: {
        id: log.participant.id.toString(),
        name: log.participant.name,
        mobile: log.participant.mobile,
        email: log.participant.email,
        category: log.participant.category,
      },
    })),

    pagination: {
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      hasNextPage: result.page < result.totalPages,
      hasPreviousPage: result.page > 1,
    },
  };
};
