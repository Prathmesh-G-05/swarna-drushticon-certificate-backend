import express from "express";
import helmet from "helmet";
import cors from "cors";
import { requestIdMiddleware } from "./middlewares/request-id.middleware.js";
import { notFoundMiddleware } from "./middlewares/not-found.middleware.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { apiRateLimiter } from "./middlewares/rate-limit.middleware.js";
import adminRoutes from "./modules/admins/admin.routes.js";
import participantRoutes from "./modules/participants/participant.routes.js";
import participantImportRoutes from "./modules/participant-imports/participant-import.routes.js";
import publicCertificateRoutes from "./modules/public-certificates/public-certificate.routes.js";
const app = express();
app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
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
app.use("/api/v1/participant-imports", participantImportRoutes);
app.use("/api/v1/public-certificates", publicCertificateRoutes);
// Unknown routes
app.use(notFoundMiddleware);

// Centralized error handling
app.use(errorMiddleware);

export default app;
