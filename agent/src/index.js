import "dotenv/config";

import { collectMetrics } from "./collector.js";
import { sendHeartbeat, sendTelemetry } from "./api.js";
import {startApplicationLogCollector} from "./applicationLogCollector.js";
import { startProcessMonitor } from "./processMonitor.js";
import { startHealthMonitor } from "./healthMonitor.js";

const agentId = "agt_021986f2bf1f";
const apiKey = "2cc80ac82b0f7f1b83b74be75e491dae96a5f2551079ed8bed0d5563a2a8eb5c";

const collectAndSendTelemetry = async()=>{

    try{

        const metrics = await collectMetrics();

        console.log("Collected Metrics:");
        console.log(metrics);

        const response = await sendTelemetry(
            agentId,
            apiKey,
            metrics
        );

        console.log("Telemetry Response:");
        console.log(response);

    }catch(error){

        console.log(
            "Telemetry Error:",
            error.response?.data || error.message
        );

    }

};

const sendAgentHeartbeat = async()=>{

    try{

        const response = await sendHeartbeat(
            agentId,
            apiKey
        );

        console.log("Heartbeat Response:");
        console.log(response);

    }catch(error){

        console.log(
            "Heartbeat Error:",
            error.response?.data || error.message
        );

    }

};

await collectAndSendTelemetry();
await sendAgentHeartbeat();

if(
    process.env.APPLICATION_LOG_PATH &&
    process.env.APPLICATION_NAME
){

    startApplicationLogCollector({

        agentId: process.env.AGENT_ID,

        apiKey: process.env.API_KEY,

        applicationName: process.env.APPLICATION_NAME,

        environment:
            process.env.APPLICATION_ENVIRONMENT || "production",

        logPath: process.env.APPLICATION_LOG_PATH
    });

}else{

    console.log(
        "Application Log Monitoring Not Configured"
    );
}

setInterval(
    sendAgentHeartbeat,
    60000
);

setInterval(
    collectAndSendTelemetry,
    50000
);

if(
    process.env.PROCESS_APPLICATION_NAME &&
    process.env.PROCESS_MATCH
){

    startProcessMonitor({

        agentId: process.env.AGENT_ID,

        apiKey: process.env.API_KEY,

        applicationName: process.env.PROCESS_APPLICATION_NAME,

        processMatch: process.env.PROCESS_MATCH,

        interval: Number(
            process.env.PROCESS_MONITOR_INTERVAL || 10000
        )

    });

}


if(
    process.env.HEALTH_CHECK_URL
){

    startHealthMonitor({

        agentId: process.env.AGENT_ID,

        apiKey: process.env.API_KEY,

        applicationName:
            process.env.APPLICATION_NAME || "DemoPaymentApp",

        healthCheckUrl:
            process.env.HEALTH_CHECK_URL,

        interval: Number(
            process.env.HEALTH_CHECK_INTERVAL || 15000
        )

    });

}