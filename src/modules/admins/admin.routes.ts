import { Router } from "express";
import {
  loginAdminController,
  getAdminProfileController,
  logoutAdminController,
} from "./admin.controller.js";

import { getDownloadHistoryController } from "./download-history.controller.js";

import { validate } from "../../middlewares/validation.middleware.js";
import { adminLoginSchema } from "./admin.schema.js";
import { downloadHistoryQuerySchema } from "./download-history.schema.js";

import { authenticateAdmin } from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/login", validate(adminLoginSchema), loginAdminController);

router.get("/me", authenticateAdmin, getAdminProfileController);

router.post("/logout", authenticateAdmin, logoutAdminController);

// Admin Download History
router.get(
  "/download-history",
  authenticateAdmin,
  validate(downloadHistoryQuerySchema, "query"),
  getDownloadHistoryController,
);

export default router;
