// Import Packages
import mongoose from "mongoose";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import bodyParser from "body-parser";

import dotenv from "dotenv";
dotenv.config();

// Import Route
import agentRoutes from "./routes/agent.route.js";
import telemetryRoutes from "./routes/telemetry.routes.js";
import incidentRoutes from "./routes/incident.routes.js";
import applicationLogRoutes from "./routes/applicationLog.routes.js";
import processHealthRoutes from "./routes/processHealth.routes.js";


const app = express();

const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map(origin => origin.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(bodyParser.json({ limit: "4kb" }));
app.use(bodyParser.urlencoded({ extended: true, limit: "4kb" }));
app.use(cookieParser());

// Routing APIs
app.use("/agents", agentRoutes);
app.use("/telemetry", telemetryRoutes);
app.use("/incidents", incidentRoutes);
app.use("/application-logs", applicationLogRoutes);
app.use("/process-health", processHealthRoutes);


const PORT = process.env.PORT || 4444;
mongoose
  .connect(process.env.DB_URI)
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server Started at ${PORT}`);
    });
  })
  .catch((err) => console.log("❌ DB Error:", err));
