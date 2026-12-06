
import express from "express";
import {
    getApplicationLogs,
    postApplicationLog
} from "../controller/applicationLog.controller.js";

import { agentAuth } from "../middleware/agentAuth.js";

const router = express.Router();

router.post("/", agentAuth, postApplicationLog);
router.get("/", getApplicationLogs);

export default router;
