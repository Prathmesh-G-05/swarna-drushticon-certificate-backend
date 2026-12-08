
import { prisma } from "../../config/prisma.js";

export const findAdminByEmail = async (email: string) => {
  return prisma.admin.findUnique({
    where: {
      email,
    },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};

export const findAdminById = async (id: bigint) => {
  return prisma.admin.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
    },
  });
};