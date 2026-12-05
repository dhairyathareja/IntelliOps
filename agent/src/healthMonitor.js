import axios from "axios";
import { sendApplicationLog } from "./api.js";

export const startHealthMonitor = (config)=>{

    const {
        agentId,
        apiKey,
        applicationName,
        healthCheckUrl,
        interval = 15000
    } = config;

    let isPreviouslyUnhealthy = false;

    const checkApplicationHealth = async()=>{

        try{

            const response = await axios.get(
                healthCheckUrl,
                {
                    timeout: 5000,
                    validateStatus: ()=>true
                }
            );

            if(response.status >= 200 && response.status < 400){

                console.log(
                    `[Health Monitor] ${applicationName}: healthy`
                );

                if(isPreviouslyUnhealthy){

                    await sendApplicationLog(
                        agentId,
                        apiKey,
                        {
                            applicationName,
                            environment: "development",
                            level: "info",
                            message: "Application health check recovered successfully",
                            statusCode: response.status,
                            method: "GET",
                            route: healthCheckUrl,
                            source: "http",
                            timestamp: new Date().toISOString()
                        }
                    );

                    console.log(
                        `[Health Monitor] ${applicationName}: recovered`
                    );

                }

                isPreviouslyUnhealthy = false;

            }
            else{

                throw {
                    message: `Health endpoint returned HTTP ${response.status}`,
                    statusCode: response.status
                };

            }

        }
        catch(error){

            console.log(
                `[Health Monitor] ${applicationName}: unhealthy`
            );

            if(!isPreviouslyUnhealthy){

                const statusCode = error.response?.status ||
                    error.statusCode || 503;

                try{

                    await sendApplicationLog(
                        agentId,
                        apiKey,
                        {
                            applicationName,
                            environment: "development",
                            level: "error",
                            message: error.message || "Application health check failed",
                            statusCode,
                            method: "GET",
                            route: healthCheckUrl,
                            errorName: "HealthCheckFailure",
                            source: "http",
                            timestamp: new Date().toISOString()
                        }
                    );

                    console.log(
                        `[Health Monitor] Failure reported to IntelliOps`
                    );

                }
                catch(logError){

                    console.error(
                        "[Health Monitor] Failed to report health failure:",
                        logError.message
                    );

                }

            }

            isPreviouslyUnhealthy = true;

        }

    };

    checkApplicationHealth();

    setInterval(checkApplicationHealth,interval);

};