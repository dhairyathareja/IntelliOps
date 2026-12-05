import express from "express";
import {
    generateIncidentAIAnalysis,
    getIncidentDetails,
    getIncidentList,
    updateIncidentStatus
} from "../controller/incident.controller.js";

const router = express.Router();

router.get("/", getIncidentList);
router.get("/:incidentId", getIncidentDetails);


router.patch("/:incidentId/status", updateIncidentStatus);

router.post("/:incidentId/ai-analysis", generateIncidentAIAnalysis);


export default router;