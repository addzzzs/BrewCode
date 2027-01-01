import { Router } from "express";
import { getSalesReport } from "../controllers/reportController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

router.get("/sales", authenticate(), authorize("admin"), getSalesReport);

export default router;
