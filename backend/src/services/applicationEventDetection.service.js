
import crypto from "crypto";
import Event from "../model/event.model.js";

const generateEventId = ()=>{
    return `evt_${crypto.randomBytes(6).toString("hex")}`;
};


const getApplicationEventType = (log)=>{

    const message = log.message.toLowerCase();
    const errorName = (log.errorName || "").toLowerCase();

    const databaseErrors = [
        "mongodb",
        "database",
        "connection timeout",
        "connection refused",
        "connection failed",
        "database unavailable",
        "sql",
        "redis"
    ];

    const isDatabaseError = databaseErrors.some((keyword)=>{
        return message.includes(keyword) ||
            errorName.includes(keyword);
    });

    if(isDatabaseError){
        return {
            source: "database",
            severity: "critical",
            message: `Database failure detected in ${log.applicationName}`
        };
    }

    if(log.level === "fatal"){
        return {
            source: "application",
            severity: "critical",
            message: `Fatal application error detected in ${log.applicationName}`
        };
    }

    if(
        log.statusCode >= 500 &&
        log.statusCode <= 599
    ){
        return {
            source: "application",
            severity: "high",
            message: `HTTP ${log.statusCode} error detected in ${log.applicationName}`
        };
    }

    if(
        log.errorName ||
        log.level === "error"
    ){
        return {
            source: "application",
            severity: "high",
            message: `Application exception detected in ${log.applicationName}`
        };
    }

    return null;
};


export const detectApplicationEvents = async(log)=>{

    const eventDetails = getApplicationEventType(log);

    if(!eventDetails){
        return null;
    }

    const existingEvent = await Event.findOne({

        agentId: log.agentId,

        applicationName: log.applicationName,

        source: eventDetails.source,

        status: "active",

        message: eventDetails.message
    });


    if(existingEvent){

        const alreadyAdded = existingEvent.relatedLogIds.some((id)=>{
            return id.toString() === log._id.toString();
        });

        if(!alreadyAdded){
            existingEvent.relatedLogIds.push(log._id);
        }

        if(
            eventDetails.severity === "critical"
        ){
            existingEvent.severity = "critical";
        }

        existingEvent.value =
            existingEvent.relatedLogIds.length;

        existingEvent.timestamp = log.timestamp;

        await existingEvent.save();

        return existingEvent;
    }


    const event = await Event.create({

        eventId: generateEventId(),

        agentId: log.agentId,

        eventType: "application",

        source: eventDetails.source,

        applicationName: log.applicationName,

        relatedLogIds: [log._id],

        metric: log.statusCode
            ? `http_${log.statusCode}`
            : "application_error",

        value: 1,

        threshold: null,

        severity: eventDetails.severity,

        message: eventDetails.message,

        status: "active",

        timestamp: log.timestamp
    });


    return event;
};
