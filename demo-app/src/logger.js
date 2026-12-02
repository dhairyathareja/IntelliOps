
import fs from "fs";
import path from "path";

const logDirectory = path.resolve("logs");

if(!fs.existsSync(logDirectory)){
    fs.mkdirSync(logDirectory, { recursive: true });
}

const logFile = path.join(
    logDirectory,
    "application.log"
);

export const writeLog = (
    level,
    message,
    details = {}
)=>{

    const log = {
        timestamp: new Date().toISOString(),
        level: level,
        message: message,
        ...details
    };

    fs.appendFileSync(
        logFile,
        JSON.stringify(log) + "\n"
    );

    console.log(log);
};
