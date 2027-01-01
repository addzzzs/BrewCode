import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import {
  getPublicSettings,
  parseSettingsUpload,
  resetSettings,
  updateSettings,
} from "../controllers/settingsController.js";

const router = Router();

router.get("/", getPublicSettings);
router.put("/", authenticate(), authorize("admin"), parseSettingsUpload, updateSettings);
router.post("/reset", authenticate(), authorize("admin"), resetSettings);

export default router;
