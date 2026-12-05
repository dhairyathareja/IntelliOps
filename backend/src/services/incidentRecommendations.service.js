import Incident from "../model/incident.model.js";

export const generateRecommendations = async(incidentId)=>{

    const incident = await Incident.findById(incidentId)
        .populate({
            path: "eventIds",
            populate: {
                path: "relatedLogIds"
            }
        });

    if(!incident){
        throw new Error("Incident not found for recommendations");
    }

    const events = incident.eventIds || [];

    const logs = events.flatMap(event=>
        event.relatedLogIds || []
    );

    const allMessages = [
        incident.rootCause || "",
        ...events.map(event=>event.message || ""),
        ...logs.map(log=>log.message || ""),
        ...logs.map(log=>log.errorName || "")
    ].join(" ").toLowerCase();

    const recommendations = [];

    const databaseFailure =
        events.some(event=>event.source === "database") ||
        /mongodb|database|connection timeout|connection refused|database unavailable/i.test(allMessages);

    const serverError =
        logs.some(log=>log.statusCode >= 500) ||
        events.some(event=>
            event.metric?.startsWith("http_5")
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

        recommendations.push(
            "Verify that the database server is running and reachable."
        );

        recommendations.push(
            "Check the database connection URI, credentials and network configuration."
        );

        recommendations.push(
            "Review database connection pool limits and connection timeout settings."
        );

    }

    if(serverError){

        recommendations.push(
            "Inspect application error logs and stack traces to identify the failing code path."
        );

        recommendations.push(
            "Verify API dependencies, environment variables and server configuration."
        );

    }

    if(highCPU){

        recommendations.push(
            "Identify CPU-intensive processes and investigate unusually high resource consumption."
        );

        recommendations.push(
            "Optimize resource-intensive operations or increase available compute capacity if necessary."
        );

    }

    if(highMemory){

        recommendations.push(
            "Inspect application memory usage and look for possible memory leaks."
        );

        recommendations.push(
            "Review memory-intensive operations and available system memory."
        );

    }

    if(highDisk){

        recommendations.push(
            "Identify large files, logs and unused data consuming disk space."
        );

        recommendations.push(
            "Clean up unnecessary files or increase available storage capacity."
        );

    }

    if(recommendations.length === 0){

        recommendations.push(
            "Collect additional application logs and infrastructure telemetry to investigate the incident."
        );

        recommendations.push(
            "Review the affected application's configuration and recent changes."
        );

    }

    incident.recommendations = recommendations;

    await incident.save();

    return incident;

};