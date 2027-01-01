import { Router } from "express";
import { createOrder } from "../controllers/orderController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

router.post("/", authenticate(), authorize("cashier"), createOrder);

export default router;
