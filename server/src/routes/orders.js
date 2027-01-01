import { Router } from "express";
import { createOrder, getOrderConfig } from "../controllers/orderController.js";
import { listActiveOrders, updateOrderStatus } from "../controllers/queueController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

router.get("/config", authenticate(), authorize("cashier"), getOrderConfig);
router.post("/", authenticate(), authorize("cashier"), createOrder);
router.get("/queue", authenticate(), authorize("barista"), listActiveOrders);
router.patch("/:id/status", authenticate(), authorize("barista"), updateOrderStatus);

export default router;
