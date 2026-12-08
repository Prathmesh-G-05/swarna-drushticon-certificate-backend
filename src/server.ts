import app from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";

const startServer = async (): Promise<void> => {
  try {
    // Connect to database before starting server
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    console.log("Database query test successful");

    console.log("Database connected successfully");

    // Start Express server
    app.listen(env.PORT, () => {
      console.log(`Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);

    await prisma.$disconnect();

    process.exit(1);
  }
};

void startServer();
