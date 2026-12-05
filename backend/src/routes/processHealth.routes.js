import express from "express";
import {
    postProcessHealth,
    getProcessHealth
} from "../controller/processHealth.controller.js";

import { agentAuth } from "../middleware/agentAuth.js";

const router = express.Router();

router.post("/", agentAuth, postProcessHealth);

router.get("/:agentId", getProcessHealth);

export default router;