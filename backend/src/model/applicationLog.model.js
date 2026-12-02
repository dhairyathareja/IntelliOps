
import mongoose, { Schema } from "mongoose";

const applicationLogSchema = new Schema(
    {
        logId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },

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

        environment: {
            type: String,
            default: "production"
        },

        level: {
            type: String,
            required: true,
            enum: [
                "info",
                "warn",
                "error",
                "fatal"
            ],
            index: true
        },

        message: {
            type: String,
            required: true
        },

        statusCode: {
            type: Number,
            default: null
        },

        method: {
            type: String,
            default: null
        },

        route: {
            type: String,
            default: null
        },

        errorName: {
            type: String,
            default: null
        },

        stackTrace: {
            type: String,
            default: null
        },

        source: {
            type: String,
            enum: [
                "application",
                "log_file",
                "http"
            ],
            default: "application"
        },

        timestamp: {
            type: Date,
            required: true,
            index: true
        }
    },
    {
        timestamps: true
    }
);

const ApplicationLog = mongoose.model(
    "ApplicationLog",
    applicationLogSchema
);

export default ApplicationLog;
