import { Router } from "express";
import {
  loginAdminController,
  getAdminProfileController,
  logoutAdminController,
} from "./admin.controller.js";
import { validate } from "../../middlewares/validation.middleware.js";
import { adminLoginSchema } from "./admin.schema.js";
import { authenticateAdmin } from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/login", validate(adminLoginSchema), loginAdminController);

router.get("/me", authenticateAdmin, getAdminProfileController);

router.post("/logout", authenticateAdmin, logoutAdminController);
export default router;