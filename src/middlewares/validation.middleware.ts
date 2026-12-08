import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/AppError.js";

type ValidationTarget = "body" | "query" | "params";

export const validate = (
  schema: ZodType,
  target: ValidationTarget = "body",
): RequestHandler => {
  return (req, res, next) => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      const message = result.error.issues
        .map((issue) => issue.message)
        .join(", ");

      return next(new AppError(message, 400));
    }

    if (!res.locals.validated) {
      res.locals.validated = {};
    }

    res.locals.validated[target] = result.data;

    next();
  };
};
