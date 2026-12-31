import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import { listUsers, createUser, setUserActive } from "../controllers/userController.js";

const router = Router();

router.use(authenticate(), authorize("admin"));
router.get("/", listUsers);
router.post("/", createUser);
router.patch("/:id", setUserActive);

export default router;
