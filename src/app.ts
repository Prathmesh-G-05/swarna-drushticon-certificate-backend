import express from "express";
import helmet from "helmet";
import { requestIdMiddleware } from "./middlewares/request-id.middleware.js";
import { notFoundMiddleware } from "./middlewares/not-found.middleware.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { apiRateLimiter } from "./middlewares/rate-limit.middleware.js";
import adminRoutes from "./modules/admins/admin.routes.js";
import participantRoutes from "./modules/participants/participant.routes.js";
const app = express();

// Request tracking
app.use(requestIdMiddleware);

// Security
app.use(helmet());

// Request body parsing
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// API rate limiting
app.use("/api", apiRateLimiter);

// Health check API
app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Certificate Management API is running",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/participants", participantRoutes);
// Unknown routes
app.use(notFoundMiddleware);

// Centralized error handling
app.use(errorMiddleware);

export default app;
