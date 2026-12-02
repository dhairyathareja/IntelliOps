
import express from "express";
import {
    postApplicationLog
} from "../controller/applicationLog.controller.js";

import { agentAuth } from "../middleware/agentAuth.js";

const router = express.Router();

router.post("/", agentAuth, postApplicationLog);

export default router;
