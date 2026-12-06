# IntelliOps backend API inventory

This inventory was derived from `backend/src/index.js`, the mounted route files, controllers, models, and agent authentication middleware. The frontend targets `VITE_API_BASE_URL` (defaults to `http://localhost:4444`). The backend defaults to port `4444` when `PORT` is unset. No backend environment values or secrets are included here.

## Authentication and response conventions

- The backend has no user or frontend authentication. The read routes used by this UI are public.
- Agent ingestion routes use `x-agent-id` and `x-api-key`, checked by `agentAuth`. The frontend does not invoke these routes or handle agent API keys.
- Most responses use `{ success, message, data }`. Errors use `{ status, message, success: false }`.
- Agent list/detail routes exclude the stored API key from their response.
- Agent status values are `online` and `offline`. Incident severities are `low`, `medium`, `high`, and `critical`. Incident statuses are `detected`, `acknowledged`, `investigating`, `resolved`, and `closed`.

## Routes mounted by the backend

| Method | Route | Authentication | Request | Successful response |
|---|---|---|---|---|
| `POST` | `/agents/register` | None | JSON: `hostname`, `ipAddress`, `operatingSystem`, `agentVersion` | `201`, `data` contains `agentId`, `apiKey`, `hostname`, `status`. Not called by the UI because it returns an agent credential. |
| `POST` | `/agents/heartbeat` | Agent headers | No required body | `data`: `agentId`, `status`, `lastHeartbeat`. |
| `GET` | `/agents` | None | No query filters or pagination | `data.agents`: agents sorted by `createdAt` descending, with API keys excluded. |
| `GET` | `/agents/:agentId` | None | Path parameter `agentId` | `data.agent`, API key excluded. |
| `POST` | `/telemetry` | Agent headers | JSON: `timestamp` optional; `metrics` with `cpu`, `memory`, `disk`, `networkRx`, `networkTx` required | `201`, `data`: `agentId`, `timestamp`, generated `events` and `incidents`. |
| `GET` | `/telemetry/latest/:agentId` | None | Path parameter | `data.telemetry`: latest record by timestamp. Returns 404 when no sample exists. |
| `GET` | `/telemetry/history/:agentId` | None | Path parameter | `data.telemetry`: up to 50 records, newest first. No time-range query parameters. Returns 404 when empty. |
| `GET` | `/incidents` | None | No query filters or pagination | `data.incidents`, newest `startedAt` first. Returns 404 when empty. |
| `GET` | `/incidents/:incidentId` | None | Path parameter | `data.incident`; `eventIds` populated and sorted oldest first. |
| `PATCH` | `/incidents/:incidentId/status` | None | JSON `{ "status": "..." }` | `data`: `incidentId`, `status`, `resolvedAt`, `closedAt`. Valid next steps only: detected → acknowledged → investigating → resolved → closed. |
| `POST` | `/incidents/:incidentId/ai-analysis` | None (server uses its private Gemini key) | No required body | `data`: `incidentId`, `rootCause`, `impact`, `recommendations`, `aiExplanation`, `aiAnalysisAt`. |
| `POST` | `/application-logs` | Agent headers | JSON includes `applicationName`, `level`, `message`; optional `environment`, `statusCode`, `method`, `route`, `errorName`, `stackTrace`, `source`, `timestamp` | `201`, `data` includes the created log summary and resulting events/incidents. |
| `POST` | `/process-health` | Agent headers | JSON includes `applicationName`, `processName`, `status`; optional `processId`, `cpuUsage`, `memoryUsage`, `timestamp` | `201`, `data` contains the created process record. |
| `GET` | `/process-health/:agentId` | None | Optional query `applicationName` | `data`: up to 100 records, newest timestamp first; `count` is also returned. |

## Frontend integration decisions

- Dashboard totals use the agent and incident list endpoints. Latest telemetry is fetched per registered agent; the newest returned sample is used for the infrastructure snapshot. No metric values are fabricated.
- Monitoring selects an agent and plots the history endpoint’s returned samples. The API does not support time-range selection.
- Agent and incident search/filter controls operate locally on the returned lists because the backend has no server-side search, filters, or pagination.
- Incident lifecycle UI offers only the next transition accepted by the controller and asks for confirmation before sending the PATCH request.
- AI analysis is triggered through the existing incident endpoint. Its failure is displayed as returned by the backend, including when the server has no Gemini key configured.
- Logs can be ingested at `POST /application-logs`, but there is no GET route for listing stored logs. The logs page explains this limitation and shows no fabricated log records.
- No standalone event read endpoint or dashboard statistics endpoint is mounted. Events are displayed from an incident’s populated `eventIds`.

## Local connectivity

The backend CORS configuration allows `http://localhost:5173` and `http://127.0.0.1:5173`. Set `VITE_API_BASE_URL` in the frontend environment to the backend origin if it is not `http://localhost:4444`.
