
import "dotenv/config";
import mongoose from "mongoose";

import Incident from "./src/model/incident.model.js";

// Register referenced models before populate()
import Event from "./src/model/event.model.js";
import ApplicationLog from "./src/model/applicationLog.model.js";

import { analyzeIncident } from "./src/services/rootCauseAnalysis.service.js";
import { generateRecommendations } from "./src/services/incidentRecommendations.service.js";

await mongoose.connect(process.env.DB_URI);

try {

    const incidents = await Incident.find({}).select("_id");

    console.log(`Found ${incidents.length} incidents.`);

    for (const incident of incidents) {

        await analyzeIncident(incident._id);

        await generateRecommendations(incident._id);

        console.log("Updated incident:", incident._id);
    }

    console.log("Incident backfill completed.");

} catch (error) {

    console.error("Backfill failed:", error);

} finally {

    await mongoose.disconnect();

}
