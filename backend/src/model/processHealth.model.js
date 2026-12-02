
import mongoose, { Schema } from "mongoose";

const processHealthSchema = new Schema(
    {
        agentId: {
            type: String,
            required: true,
            index: true
        },

        applicationName: {
            type: String,
            required: true,
            index: true
        },

        processName: {
            type: String,
            required: true
        },

        processId: {
            type: Number,
            default: null
        },

        status: {
            type: String,
            required: true,
            enum: [
                "running",
                "stopped"
            ],
            index: true
        },

        cpuUsage: {
            type: Number,
            default: null
        },

        memoryUsage: {
            type: Number,
            default: null
        },

        timestamp: {
            type: Date,
            required: true
        }
    },
    {
        timestamps: true
    }
);

processHealthSchema.index({
    agentId: 1,
    applicationName: 1,
    timestamp: -1
});

const ProcessHealth = mongoose.model(
    "ProcessHealth",
    processHealthSchema
);

export default ProcessHealth;
