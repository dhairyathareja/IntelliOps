import si from "systeminformation";
import { sendProcessHealth } from "./api.js";

export const startProcessMonitor = (config)=>{

    const {
        agentId,
        apiKey,
        applicationName,
        processMatch,
        interval = 10000
    } = config;

    const monitorProcess = async()=>{

        try{

            const processData = await si.processes();

            const targetProcess = processData.list.find((process)=>{

                const processCommand = String(process.command || "")
                    .toLowerCase();

                return processCommand.includes(
                    processMatch.toLowerCase()
                );

            });

            const payload = {

                applicationName,

                processName: applicationName,

                processId: targetProcess?.pid || null,

                status: targetProcess ? "running" : "stopped",

                cpuUsage: targetProcess
                    ? Number(targetProcess.cpu.toFixed(2))
                    : null,

                memoryUsage: targetProcess
                    ? Number(targetProcess.memRss.toFixed(2))
                    : null,

                timestamp: new Date().toISOString()

            };

            await sendProcessHealth(agentId,apiKey,payload);

            console.log(
                `[Process Monitor] ${applicationName}: ${payload.status}`
            );

        }
        catch(error){

            console.error(
                "[Process Monitor Error]:",
                error.message
            );

        }

    };

    monitorProcess();

    setInterval(monitorProcess,interval);

};