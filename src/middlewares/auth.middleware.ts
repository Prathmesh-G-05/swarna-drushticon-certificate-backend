import type { RequestHandler } from "express";
import { jwtVerify } from "jose";
import { env } from "../config/env.js";
import { findAdminById } from "../modules/admins/admin.repository.js";
import { AppError } from "../utils/AppError.js";

const secret = new TextEncoder().encode(env.JWT_ACCESS_TOKEN_SECRET);

export const authenticateAdmin: RequestHandler = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return next(new AppError("Authentication required", 401));
  }

  const token = authorization.slice("Bearer ".length).trim();

  if (!token) {
    return next(new AppError("Authentication required", 401));
  }

  let adminId: string;

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    if (!payload.sub || !/^\d+$/.test(payload.sub)) {
      return next(new AppError("Invalid or expired access token", 401));
    }

    adminId = payload.sub;
  } catch {
    return next(new AppError("Invalid or expired access token", 401));
  }

  const admin = await findAdminById(BigInt(adminId));

  if (!admin || !admin.isActive) {
    return next(new AppError("Invalid or expired access token", 401));
  }
  res.locals.adminId = admin.id.toString();

  res.locals.admin = {
    id: admin.id.toString(),
    name: admin.name,
    email: admin.email,
    isActive: admin.isActive,
  };

  next();
};
