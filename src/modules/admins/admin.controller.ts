import type { RequestHandler } from "express";

import { loginAdmin } from "./admin.service.js";
import { sendSuccess } from "../../utils/response.js";
import type { AdminLoginInput } from "./admin.types.js";

export const loginAdminController: RequestHandler = async (req, res) => {
  const loginInput = req.body as AdminLoginInput;

  const result = await loginAdmin(loginInput);

  return sendSuccess(res, {
    message: "Admin login successful",
    data: result,
  });
};

export const getAdminProfileController: RequestHandler = (_req, res) => {
  const admin = res.locals.admin;

  return sendSuccess(res, {
    message: "Admin profile fetched successfully",
    data: { admin },
  });
};


export const logoutAdminController: RequestHandler = (_req, res) => {
  return sendSuccess(res, {
    message: "Admin logout successful. Please clear your access token.",
  });
};
