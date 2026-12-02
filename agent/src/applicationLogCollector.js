
import fs from "fs";
import {
    sendApplicationLog
} from "./api.js";


const parseApplicationLog = (line,config)=>{

    line = line.trim();

    if(!line){
        return null;
    }

    let log = {};

    // Support JSON formatted application logs
    try{

        const parsedLog = JSON.parse(line);

        const level = (parsedLog.level || "info").toLowerCase();

        if(level === "debug" || level === "info"){
            return null;
        }

        log = {
            applicationName: config.applicationName,
            environment: config.environment,
            level: level === "warning" ? "warn" : level,
            message: String(parsedLog.message || line),
            statusCode: parsedLog.statusCode || null,
            method: parsedLog.method || null,
            route: parsedLog.route || null,
            errorName: parsedLog.errorName || null,
            stackTrace: parsedLog.stackTrace || parsedLog.stack || null,
            source: "log_file",
            timestamp: parsedLog.timestamp
                ? new Date(parsedLog.timestamp)
                : new Date()
        };

        return log;

    }catch(error){

        // Continue with plain-text parsing
    }


    // Detect log level
    const levelMatch = line.match(
        /\b(FATAL|ERROR|WARN(?:ING)?|INFO|DEBUG)\b/i
    );

    let level = levelMatch
        ? levelMatch[1].toLowerCase()
        : null;

    if(level === "warning"){
        level = "warn";
    }

    if(level === "debug" || level === "info"){
        return null;
    }


    // Detect HTTP status code
    const statusMatch = line.match(
        /\b([45]\d{2})\b/
    );

    const statusCode = statusMatch
        ? Number(statusMatch[1])
        : null;


    // Detect HTTP method and route
    const routeMatch = line.match(
        /\b(GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)\s+([^\s]+)/
    );


    // Detect exception name
    const errorMatch = line.match(
        /\b([A-Za-z_$][\w$]*(?:Error|Exception))\b/
    );


    // Detect timestamp
    const timestampMatch = line.match(
        /^\[?(\d{4}-\d{2}-\d{2}T[^\s\]]+)\]?\s*/
    );

    const timestamp = timestampMatch
        ? new Date(timestampMatch[1])
        : new Date();


    // Determine severity
    if(!level){

        if(statusCode >= 500){
            level = "error";
        }
        else if(statusCode >= 400){
            level = "warn";
        }
        else{
            return null;
        }
    }


    if(!["warn","error","fatal"].includes(level)){
        return null;
    }


    return {

        applicationName: config.applicationName,

        environment: config.environment,

        level: level,

        message: line,

        statusCode: statusCode,

        method: routeMatch
            ? routeMatch[1]
            : null,

        route: routeMatch
            ? routeMatch[2]
            : null,

        errorName: errorMatch
            ? errorMatch[1]
            : null,

        stackTrace: null,

        source: "log_file",

        timestamp: isNaN(timestamp.getTime())
            ? new Date()
            : timestamp
    };
};


export const startApplicationLogCollector = (config)=>{

    let filePosition = 0;

    let pendingText = "";

    let isReading = false;


    const pollLogFile = async()=>{

        if(isReading){
            return;
        }

        isReading = true;

        try{

            const fileStats = await fs.promises.stat(
                config.logPath
            );


            // Handle file truncation
            if(fileStats.size < filePosition){

                filePosition = 0;

                pendingText = "";
            }


            if(fileStats.size === filePosition){
                return;
            }


            const bytesToRead =
                fileStats.size - filePosition;

            const buffer = Buffer.alloc(bytesToRead);

            const fileHandle = await fs.promises.open(
                config.logPath,
                "r"
            );

            try{

                const { bytesRead } = await fileHandle.read(
                    buffer,
                    0,
                    bytesToRead,
                    filePosition
                );

                filePosition += bytesRead;

                pendingText += buffer
                    .subarray(0,bytesRead)
                    .toString("utf8");

            }finally{

                await fileHandle.close();
            }


            const lines = pendingText.split(/\r?\n/);

            pendingText = lines.pop() || "";


            for(const line of lines){

                const log = parseApplicationLog(
                    line,
                    config
                );

                if(!log){
                    continue;
                }

                try{

                    const response = await sendApplicationLog(
                        config.agentId,
                        config.apiKey,
                        log
                    );

                    console.log(
                        "Application Log Sent:",
                        response.data.logId
                    );

                }catch(error){

                    console.log(
                        "Application Log Error:",
                        error.response?.data || error.message
                    );
                }
            }

        }catch(error){

            console.log(
                "Log Collector Error:",
                error.message
            );

        }finally{

            isReading = false;
        }
    };


    console.log(
        `Application Log Monitoring Started: ${config.applicationName}`
    );

    console.log(
        `Monitoring File: ${config.logPath}`
    );


    // Check for newly appended log entries every 2 seconds
    const interval = setInterval(
        pollLogFile,
        2000
    );

    return interval;
};
