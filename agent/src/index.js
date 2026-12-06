import "dotenv/config";

import { collectMetrics } from "./collector.js";
import { sendHeartbeat, sendTelemetry, validateAgentConfiguration } from "./api.js";
import {startApplicationLogCollector} from "./applicationLogCollector.js";
import { startProcessMonitor } from "./processMonitor.js";
import { startHealthMonitor } from "./healthMonitor.js";

validateAgentConfiguration();

const agentId = process.env.AGENT_ID;
const apiKey = process.env.API_KEY;

if (!agentId || !apiKey) {
    throw new Error(
        "Missing AGENT_ID or API_KEY in agent environment"
    );
}

const collectAndSendTelemetry = async()=>{

    try{

        const metrics = await collectMetrics();

        console.log("Collected Metrics:");
        console.log(metrics);

        const response = await sendTelemetry(metrics);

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

        const response = await sendHeartbeat();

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

        applicationName: process.env.PROCESS_APPLICATION_NAME,

        processMatch: process.env.PROCESS_MATCH,

        interval: Number(
            process.env.PROCESS_MONITOR_INTERVAL || 10000
        )

    });

}


if(
    process.env.HEALTH_CHECK_URL &&
    (process.env.APPLICATION_NAME || process.env.PROCESS_APPLICATION_NAME)
){

    startHealthMonitor({

        applicationName:
            process.env.APPLICATION_NAME || process.env.PROCESS_APPLICATION_NAME,

        environment:
            process.env.APPLICATION_ENVIRONMENT || "production",

        healthCheckUrl:
            process.env.HEALTH_CHECK_URL,

        interval: Number(
            process.env.HEALTH_CHECK_INTERVAL || 15000
        )

    });

}
else if(process.env.HEALTH_CHECK_URL){
    console.log("Health monitoring requires APPLICATION_NAME or PROCESS_APPLICATION_NAME");
}
