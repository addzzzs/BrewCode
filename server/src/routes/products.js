import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import {
  archiveProduct,
  createProduct,
  listProducts,
  setAvailability,
  updateProduct,
} from "../controllers/productController.js";

const router = Router();

router.use(authenticate(), authorize("admin"));
router.get("/", listProducts);
router.post("/", createProduct);
router.put("/:id", updateProduct);
router.patch("/:id/availability", setAvailability);
router.patch("/:id/archive", archiveProduct);

export default router;
