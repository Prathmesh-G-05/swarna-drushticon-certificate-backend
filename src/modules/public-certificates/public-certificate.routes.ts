import { Router } from "express";
import { validate } from "../../middlewares/validation.middleware.js";
import {
  certificateLookupRateLimiter,
  certificateDownloadRateLimiter,
} from "../../middlewares/public-certificate-rate-limit.middleware.js";

import {
  certificateLookupSchema,
  certificateDownloadSchema,
} from "./public-certificate.schema.js";

import {
  lookupCertificateController,
  downloadCertificateController,
} from "./public-certificate.controller.js";

const router = Router();

router.get(
  "/lookup",
  certificateLookupRateLimiter,
  validate(certificateLookupSchema, "query"),
  lookupCertificateController,
);

router.post(
  "/download",
  certificateDownloadRateLimiter,
  validate(certificateDownloadSchema, "body"),
  downloadCertificateController,
);

export default router;
