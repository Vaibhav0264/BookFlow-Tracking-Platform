import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authController } from "./auth.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { issueCsrfToken, requireCsrf } from "../../middleware/csrf.js";
import { asyncHandler } from "../../utils/http.js";

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: { message: "Too many authentication attempts. Try again later." } },
});

router.get("/csrf", issueCsrfToken);
router.post("/register", authLimiter, requireCsrf, asyncHandler(authController.register));
router.post("/login", authLimiter, requireCsrf, asyncHandler(authController.login));
router.post("/admin/login", authLimiter, requireCsrf, asyncHandler(authController.adminLogin));
router.post("/refresh", requireCsrf, asyncHandler(authController.refresh));
router.post("/logout", requireCsrf, asyncHandler(authController.logout));
router.get("/me", authenticate, authController.me);
router.get("/google", asyncHandler(authController.googleStart));
router.get("/google/callback", asyncHandler(authController.googleCallback));

export default router;
