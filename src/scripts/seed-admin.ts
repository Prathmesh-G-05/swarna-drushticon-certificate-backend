import "dotenv/config";
import { z } from "zod";
import { hash } from "bcryptjs";

import { prisma } from "../config/prisma.js";

const seedEnvSchema = z.object({
  ADMIN_NAME: z.string().trim().min(2).max(100),

  ADMIN_EMAIL: z
    .string()
    .email()
    .transform((value) => value.toLowerCase())
    .refine(
      (value) => value === "prathamesh.geneka@gmail.com",
      "Only the configured fixed admin email is allowed",
    ),

  ADMIN_PASSWORD: z
    .string()
    .min(8, "Admin password must contain at least 8 characters")
    .refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72,
      "Admin password cannot exceed 72 bytes",
    ),
});

const parsedEnv = seedEnvSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid admin seed configuration:");
  console.error(parsedEnv.error.flatten().fieldErrors);
  throw new Error("Admin seed environment validation failed");
}

const seedAdmin = async (): Promise<void> => {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = parsedEnv.data;

    const existingAdmin = await prisma.admin.findUnique({
      where: {
        email: ADMIN_EMAIL,
      },
      select: {
        id: true,
      },
    });

    if (existingAdmin) {
      console.log("Fixed admin already exists. No changes made.");
      return;
    }

    const passwordHash = await hash(ADMIN_PASSWORD, 12);

    await prisma.admin.create({
      data: {
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        passwordHash,
        isActive: true,
      },
    });

    console.log("Fixed admin created successfully.");
  } catch (error) {
    console.error("Admin seed failed:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

void seedAdmin();
