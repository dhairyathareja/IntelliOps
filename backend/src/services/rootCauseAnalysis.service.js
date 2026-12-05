import Incident from "../model/incident.model.js";

const analyzeEvidence = (events)=>{

    const logs = events.flatMap((event)=>
        event.relatedLogIds || []
    );

    const allMessages = [
        ...events.map(event=>event.message || ""),
        ...logs.map(log=>log.message || ""),
        ...logs.map(log=>log.errorName || "")
    ].join(" ").toLowerCase();

    const databaseFailure =
        events.some(event=>event.source === "database") ||
        /mongodb|database|connection timeout|connection refused|database unavailable|mongo server/i.test(allMessages);

    const serverError =
        logs.some(log=>log.statusCode >= 500) ||
        events.some(event=>
            event.metric?.startsWith("http_5") ||
            /http 5\d\d|internal server error/i.test(event.message || "")
        );

    const highCPU = events.some(event=>
        event.source === "cpu"
    );

    const highMemory = events.some(event=>
        event.source === "memory"
    );

    const highDisk = events.some(event=>
        event.source === "disk"
    );

    if(databaseFailure){

        return {
            rootCause: "Probable database connection failure. The application logs indicate that the application could not establish or maintain a database connection.",
            impact: "Database-dependent application operations may fail, resulting in unsuccessful API requests and degraded application availability.",
            affectedComponents: ["Application", "Database"]
        };

    }

    if(serverError){

        return {
            rootCause: "Probable internal application or server error. The application is generating HTTP 5xx responses.",
            impact: "Users may experience failed requests or interruption of application functionality.",
            affectedComponents: ["Application", "API"]
        };

    }

    if(highCPU){

        return {
            rootCause: "High CPU utilization detected. The infrastructure may be experiencing excessive processing load.",
            impact: "Application response times and overall system performance may be degraded.",
            affectedComponents: ["Infrastructure", "CPU"]
        };

    }

    if(highMemory){

        return {
            rootCause: "High memory utilization detected. Available system memory may be insufficient for current workloads.",
            impact: "The application may experience slower performance or memory-related failures.",
            affectedComponents: ["Infrastructure", "Memory"]
        };

    }

    if(highDisk){

        return {
            rootCause: "High disk utilization detected. Available storage capacity is running low.",
            impact: "The application may experience storage-related errors if disk capacity is exhausted.",
            affectedComponents: ["Infrastructure", "Disk"]
        };

    }

    return {
        rootCause: "Root cause could not be determined from the available monitoring data.",
        impact: "The incident has been detected, but additional application logs and telemetry are required to determine its actual impact.",
        affectedComponents: ["Application"]
    };

};


export const analyzeIncident = async(incidentId)=>{

    const incident = await Incident.findById(incidentId)
        .populate({
            path: "eventIds",
            populate: {
                path: "relatedLogIds"
            }
        });

    if(!incident){
        throw new Error("Incident not found for root cause analysis");
    }

    const analysis = analyzeEvidence(incident.eventIds);

    incident.rootCause = analysis.rootCause;

    incident.impact = analysis.impact;

    incident.affectedComponents = analysis.affectedComponents;

    await incident.save();

    return incident;

};