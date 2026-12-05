
import crypto from "crypto";
import Event from "../model/event.model.js";
import Incident from "../model/incident.model.js";

const CORRELATION_WINDOW = 5 * 60 * 1000;

const generateIncidentId = () => {
    return `inc_${crypto.randomBytes(6).toString("hex")}`;
};

const infrastructureSources = [
    "cpu",
    "memory",
    "disk",
    "network",
    "heartbeat",
    "process",
    "service"
];

const applicationSources = [
    "application",
    "database",
    "log"
];

const getHighestSeverity = (events) => {
    const severityOrder = {
        low: 1,
        medium: 2,
        high: 3,
        critical: 4
    };

    let highestSeverity = "low";

    for (const event of events) {
        if (
            severityOrder[event.severity] >
            severityOrder[highestSeverity]
        ) {
            highestSeverity = event.severity;
        }
    }

    return highestSeverity;
};

const getIncidentTitle = (events) => {
    if (events.length === 1) {
        const event = events[0];

        if (event.source === "cpu") return "High CPU Utilization";
        if (event.source === "memory") return "High Memory Utilization";
        if (event.source === "disk") return "High Disk Utilization";
        if (event.source === "database") return "Database Failure";
        if (event.source === "application") return "Application Error";

        return event.message;
    }

    const sources = events.map(event => event.source);

    if (
        sources.includes("cpu") &&
        sources.includes("memory")
    ) {
        return "High Resource Utilization";
    }

    if (sources.includes("database") ||
        sources.includes("application") ||
        sources.includes("log")) {
        return "Application Incident Detected";
    }

    return "Multiple Infrastructure Events Detected";
};

const getIncidentDescription = (events) => {
    return events.map(event => event.message).join(". ");
};

const getAffectedComponents = (events) => {
    const componentMap = {
        cpu: "CPU",
        memory: "Memory",
        disk: "Disk",
        network: "Network",
        heartbeat: "Server",
        process: "Process",
        service: "Service",
        application: "Application",
        database: "Database",
        log: "Application Logs"
    };

    return [
        ...new Set(
            events
                .map(event => componentMap[event.source])
                .filter(Boolean)
        )
    ];
};

export const correlateEvents = async (agentId, currentEvent) => {

    // Prevent an event from being attached to another incident.
    const alreadyLinkedIncident = await Incident.findOne({
        eventIds: currentEvent._id
    });

    if (alreadyLinkedIncident) {
        return alreadyLinkedIncident.status === "closed" ||
            alreadyLinkedIncident.status === "resolved"
            ? null
            : alreadyLinkedIncident;
    }

    const isInfrastructureEvent =
        infrastructureSources.includes(currentEvent.source);

    const allowedSources = isInfrastructureEvent
        ? infrastructureSources
        : applicationSources;

    const windowStart = new Date(
        new Date(currentEvent.timestamp).getTime()
        - CORRELATION_WINDOW
    );

    const windowEnd = new Date(
        new Date(currentEvent.timestamp).getTime()
        + CORRELATION_WINDOW
    );

    const query = {
        agentId,
        status: "active",
        source: { $in: allowedSources },
        timestamp: {
            $gte: windowStart,
            $lte: windowEnd
        }
    };

    // Application events should only correlate within the same application.
    if (!isInfrastructureEvent) {
        query.applicationName = currentEvent.applicationName;
    }

    const relatedEvents = await Event.find(query).sort({
        timestamp: 1
    });

    // Ensure the current event is included.
    const candidateEvents = relatedEvents.some(
        event => event._id.toString() === currentEvent._id.toString()
    )
        ? relatedEvents
        : [currentEvent, ...relatedEvents];

    const candidateIds = candidateEvents.map(event => event._id);

    // Find events that have already been assigned to any incident.
    const linkedIncidents = await Incident.find({
        eventIds: { $in: candidateIds }
    }).select("eventIds");

    const linkedEventIds = new Set();

    for (const incident of linkedIncidents) {
        for (const id of incident.eventIds) {
            linkedEventIds.add(id.toString());
        }
    }

    const unassignedEvents = candidateEvents.filter(
        event => !linkedEventIds.has(event._id.toString())
    );

    if (unassignedEvents.length === 0) {
        return null;
    }

    const unassignedIds = unassignedEvents.map(event => event._id);

    // Reuse an active incident only when it already contains a related event.
    const existingIncident = await Incident.findOne({
        agentId,
        status: {
            $in: ["detected", "acknowledged", "investigating"]
        },
        eventIds: { $in: candidateIds }
    });

    if (existingIncident) {
        existingIncident.eventIds.push(...unassignedIds);

        const updatedEvents = await Event.find({
            _id: { $in: [...existingIncident.eventIds] }
        });

        existingIncident.severity = getHighestSeverity(updatedEvents);
        existingIncident.title = getIncidentTitle(updatedEvents);
        existingIncident.description = getIncidentDescription(updatedEvents);
        existingIncident.affectedComponents =
            getAffectedComponents(updatedEvents);

        await existingIncident.save();

        return existingIncident;
    }

    const incident = await Incident.create({
        incidentId: generateIncidentId(),
        agentId,

        title: getIncidentTitle(unassignedEvents),
        description: getIncidentDescription(unassignedEvents),
        severity: getHighestSeverity(unassignedEvents),

        status: "detected",
        eventIds: unassignedIds,

        affectedComponents: getAffectedComponents(unassignedEvents),

        rootCause: null,
        impact: null,

        startedAt: unassignedEvents[0].timestamp
    });

    return incident;
};
