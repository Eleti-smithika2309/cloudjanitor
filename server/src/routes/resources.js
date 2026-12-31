import express from "express";
import {
  listResources,
  createResource,
  updateResource,
  removeResource,
  deleteResource,
} from "../controllers/resourceController.js";

const router = express.Router();

router.get("/resources", listResources);
router.post("/resources", createResource);
router.put("/resources/:id", updateResource);
router.patch("/resources/:id/remove", removeResource);
router.delete("/resources/:id", deleteResource);

export default router;
