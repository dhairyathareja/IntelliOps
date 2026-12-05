
import crypto from "crypto";
import ApplicationLog from "../model/applicationLog.model.js";
import ErrorWrapper from "../utils/ErrorWrapper.js";
import ErrorHandler from "../utils/ErrorHandler.js";
import { detectApplicationEvents, resolveApplicationEvents } from "../services/applicationEventDetection.service.js";
import { correlateEvents } from "../services/eventCorrelation.service.js";
import { analyzeIncident } from "../services/rootCauseAnalysis.service.js";
import { generateRecommendations } from "../services/incidentRecommendations.service.js";

export const postApplicationLog = ErrorWrapper(async(req,res,next)=>{

    const {
        applicationName,
        environment,
        level,
        message,
        statusCode,
        method,
        route,
        errorName,
        stackTrace,
        source,
        timestamp
    } = req.body;

    if(!applicationName){
        throw new ErrorHandler(400,`Please Provide Application Name`);
    }

    if(!level){
        throw new ErrorHandler(400,`Please Provide Log Level`);
    }

    if(!message){
        throw new ErrorHandler(400,`Please Provide Log Message`);
    }

    const allowedLevels = [
        "info",
        "warn",
        "error",
        "fatal"
    ];

    if(!allowedLevels.includes(level)){
        throw new ErrorHandler(400,`Invalid Application Log Level`);
    }

    if(statusCode !== undefined && statusCode !== null){

        if(
            !Number.isInteger(statusCode) ||
            statusCode < 100 ||
            statusCode > 599
        ){
            throw new ErrorHandler(400,`Invalid HTTP Status Code`);
        }
    }

    const allowedSources = [
        "application",
        "log_file",
        "http"
    ];

    const logSource = source || "application";

    if(!allowedSources.includes(logSource)){
        throw new ErrorHandler(400,`Invalid Application Log Source`);
    }

    const logTimestamp = timestamp
        ? new Date(timestamp)
        : new Date();

    if(isNaN(logTimestamp.getTime())){
        throw new ErrorHandler(400,`Invalid Log Timestamp`);
    }

    const applicationLog = await ApplicationLog.create({

        logId: `log_${crypto.randomBytes(6).toString("hex")}`,

        agentId: req.agent.agentId,

        applicationName: applicationName,

        environment: environment || "production",

        level: level,

        message: message,

        statusCode: statusCode ?? null,

        method: method || null,

        route: route || null,

        errorName: errorName || null,

        stackTrace: stackTrace || null,

        source: logSource,

        timestamp: logTimestamp
    });

    const resolvedIncidents = await resolveApplicationEvents(
        applicationLog
    );

    const event = await detectApplicationEvents(applicationLog);

    let incident = null;

    if(event){

        incident = await correlateEvents(
            req.agent.agentId,
            event
        );

        if(incident){
            incident = await analyzeIncident(incident._id);
            incident = await generateRecommendations(incident._id);
        }

    }

    res.status(201)
    .json({
        success:true,
        message:`Application Log Received Successfully`,
        data:{
            logId:applicationLog.logId,
            agentId:applicationLog.agentId,
            applicationName:applicationLog.applicationName,
            level:applicationLog.level,
            timestamp:applicationLog.timestamp,
            event:event,
            incident:incident,
            resolvedIncidents
        }
    });
    
});


