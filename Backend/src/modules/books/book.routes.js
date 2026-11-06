import { Router } from "express";
import { authenticate, requireAdmin } from "../../middleware/authenticate.js";
import { requireCsrf } from "../../middleware/csrf.js";
import { asyncHandler } from "../../utils/http.js";
import { bookController } from "./book.controller.js";

const router = Router();
router.use(authenticate);

router.get("/stats", asyncHandler(bookController.stats));
router.get("/", asyncHandler(bookController.list));
router.get("/:id", asyncHandler(bookController.getById));
router.post("/", requireCsrf, requireAdmin, asyncHandler(bookController.create));
router.patch("/:id", requireCsrf, requireAdmin, asyncHandler(bookController.update));
router.delete("/:id", requireCsrf, requireAdmin, asyncHandler(bookController.remove));

export default router;
