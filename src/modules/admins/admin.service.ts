import { SignJWT } from "jose";
import { compare } from "bcryptjs";

import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { findAdminByEmail } from "./admin.repository.js";

import type { AdminLoginInput, AdminLoginResponse } from "./admin.types.js";

export const loginAdmin = async (
  input: AdminLoginInput,
): Promise<AdminLoginResponse> => {
  // 1. Find admin using email
  const admin = await findAdminByEmail(input.email);

  // 2. Verify admin and password
  if (!admin || !admin.isActive) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await compare(input.password, admin.passwordHash);

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  // 3. Generate JWT access token
  const secret = new TextEncoder().encode(env.JWT_ACCESS_TOKEN_SECRET);

  const accessToken = await new SignJWT({
    email: admin.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(admin.id.toString())
    .setIssuedAt()
    .setExpirationTime(env.JWT_ACCESS_TOKEN_EXPIRES_IN)
    .sign(secret);

  // 4. Prepare safe admin profile
  return {
    admin: {
      id: admin.id.toString(),
      name: admin.name,
      email: admin.email,
      isActive: admin.isActive,
      createdAt: admin.createdAt,
      updatedAt: admin.updatedAt,
    },
    accessToken,
  };
};
