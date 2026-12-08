import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

export const requestIdMiddleware: RequestHandler = (_req, res, next) => {
  const requestId = randomUUID();

  // Store ID for use in later middleware and controllers
  res.locals.requestId = requestId;

  // Send ID to API client
  res.setHeader("X-Request-ID", requestId);

  next();
};
