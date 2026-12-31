import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "../controllers/categoryController.js";

const router = Router();

router.use(authenticate(), authorize("admin"));
router.get("/", listCategories);
router.post("/", createCategory);
router.patch("/:id", updateCategory);
router.delete("/:id", deleteCategory);

export default router;
