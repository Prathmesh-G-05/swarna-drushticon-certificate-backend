import type { RequestHandler } from "express";
import { sendSuccess } from "../../utils/response.js";
import { getDownloadHistoryService } from "./download-history.service.js";
import type { FindDownloadHistoryParams } from "./download-history.repository.js";

export const getDownloadHistoryController: RequestHandler = async (
  _req,
  res,
) => {
  const query = res.locals.validated.query as FindDownloadHistoryParams;

  const result = await getDownloadHistoryService(query);

  return sendSuccess(res, {
    message: "Download history fetched successfully",
    data: result,
  });
};
