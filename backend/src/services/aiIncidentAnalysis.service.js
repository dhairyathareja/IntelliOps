import axios from "axios";
import Incident from "../model/incident.model.js";

export const generateAIIncidentAnalysis = async(incidentId)=>{

    const incident = await Incident.findOne({incidentId: incidentId})
        .populate({
            path: "eventIds",
            populate: {
                path: "relatedLogIds"
            }
        });

    if(!incident){
        throw new Error("Incident not found");
    }

    if(!process.env.GEMINI_API_KEY){
        throw new Error("GEMINI_API_KEY is missing from environment variables");
    }

    const events = (incident.eventIds || []).map(event=>({

        source: event.source,
        eventType: event.eventType,
        severity: event.severity,
        message: event.message,
        metric: event.metric,
        value: event.value

    }));

    const logs = (incident.eventIds || []).flatMap(event=>
        (event.relatedLogIds || []).map(log=>({

            applicationName: log.applicationName,
            level: log.level,
            message: log.message,
            statusCode: log.statusCode,
            errorName: log.errorName,
            timestamp: log.timestamp

        }))
    );

    const prompt = `
You are an application reliability assistant working inside IntelliOps.

Analyze the following incident evidence and explain it to a software client.

INCIDENT:
Title: ${incident.title}
Description: ${incident.description}
Severity: ${incident.severity}
Status: ${incident.status}

RULE-BASED ROOT CAUSE:
${incident.rootCause || "Not available"}

IMPACT:
${incident.impact || "Not available"}

AFFECTED COMPONENTS:
${JSON.stringify(incident.affectedComponents || [])}

EXISTING RECOMMENDATIONS:
${JSON.stringify(incident.recommendations || [])}

EVENTS:
${JSON.stringify(events)}

APPLICATION LOGS:
${JSON.stringify(logs)}

Provide a concise, practical explanation using these sections:

1. Incident Summary
2. Probable Root Cause
3. Why This May Have Happened
4. Application Impact
5. Recommended Fixes
6. First Thing to Check

Important rules:
- Use only the supplied evidence.
- Never invent errors, metrics, configurations or infrastructure details.
- Clearly distinguish confirmed observations from probable causes.
- If evidence is insufficient, explicitly say so.
- Do not claim that you fixed the application.
- Keep recommendations practical and understandable.
- Do not expose secrets or credentials.
`;

    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    
    let response;

    console.log("========== GEMINI AI DEBUG ==========");
    console.log("Incident ID:", incidentId);
    console.log("Gemini Model:", model);
    console.log("API Key Present:", !!process.env.GEMINI_API_KEY);
    console.log("Endpoint Version: v1beta");

    try {
        response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
            {
                contents: [
                    {
                        parts: [
                            {
                                text: prompt
                            }
                        ]
                    }
                ],
                generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: 1200
                }
            },
            {
                headers: {
                    "Content-Type": "application/json"
                },
                timeout: 30000
            }
        );

        console.log("Gemini Status:", response.status);
        console.log("Gemini Response Received:", !!response.data);

    } catch (error) {
        console.error("========== GEMINI API FAILURE ==========");
        console.error("HTTP Status:", error.response?.status);
        console.error(
            "Gemini Error Details:",
            JSON.stringify(error.response?.data || error.message, null, 2)
        );
        console.error("========================================");

        throw error;
    }


    const aiExplanation = response.data?.candidates?.[0]?.content?.parts
        ?.map(part=>part.text || "")
        .join("\n")
        .trim();

    if(!aiExplanation){
        throw new Error("Gemini returned an empty response");
    }

    incident.aiExplanation = aiExplanation;
    incident.aiAnalysisAt = new Date();

    await incident.save();

    return incident;

};