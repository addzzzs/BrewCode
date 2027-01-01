import { Router } from "express";
import { createOrder, getOrderConfig } from "../controllers/orderController.js";
import { listActiveOrders, updateOrderStatus } from "../controllers/queueController.js";
import {
  listCashierOrders,
  listPendingVoidRequests,
  requestOrderVoid,
  reviewOrderVoid,
} from "../controllers/voidController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

router.get("/config", authenticate(), authorize("cashier"), getOrderConfig);
router.post("/", authenticate(), authorize("cashier"), createOrder);
router.get("/queue", authenticate(), authorize("barista"), listActiveOrders);
router.patch("/:id/status", authenticate(), authorize("barista"), updateOrderStatus);
router.get("/mine", authenticate(), authorize("cashier"), listCashierOrders);
router.post("/:id/void-requests", authenticate(), authorize("cashier"), requestOrderVoid);
router.get("/void-requests", authenticate(), authorize("admin"), listPendingVoidRequests);
router.patch("/:id/void-review", authenticate(), authorize("admin"), reviewOrderVoid);

export default router;
