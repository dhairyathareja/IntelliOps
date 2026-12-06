import axios from "axios";

const API_URL = (
    process.env.API_URL || "http://localhost:4444"
).replace(/\/$/, "");

export const validateAgentConfiguration = () => {
    const missing = [
        ["API_URL", getApiUrl()],
        ["AGENT_ID", process.env.AGENT_ID],
        ["API_KEY", process.env.API_KEY]
    ].filter(([, value]) => !value).map(([name]) => name);

    if (missing.length) {
        throw new Error(`Missing required agent environment variable(s): ${missing.join(", ")}`);
    }
};

const requestConfig = () => ({ headers: {
    "x-agent-id": process.env.AGENT_ID,
    "x-api-key": process.env.API_KEY
} });

export const sendTelemetry = async (metrics) => {
    const response = await axios.post(`${getApiUrl()}/telemetry/`, {
        timestamp: new Date(),
        metrics
    }, requestConfig());
    return response.data;
};

export const sendHeartbeat = async () => {
    const response = await axios.post(`${getApiUrl()}/agents/heartbeat`, {}, requestConfig());
    return response.data;
};

export const sendApplicationLog = async (log) => {
    const response = await axios.post(`${getApiUrl()}/application-logs/`, log, requestConfig());
    return response.data;
};

export const sendProcessHealth = async (processData) => {
    const response = await axios.post(`${getApiUrl()}/process-health/`, processData, requestConfig());
    return response.data;
};
