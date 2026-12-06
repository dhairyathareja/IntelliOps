import axios from 'axios'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4444'
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
})

export const agentsApi = {
  list: () => api.get('/agents'),
  get: (id) => api.get(`/agents/${encodeURIComponent(id)}`),
  register: (agent) => api.post('/agents/register', agent),
}
export const applicationLogsApi = {
  list: (params = {}) => api.get('/application-logs', { params }),
}
export const telemetryApi = {
  latest: (id) => api.get(`/telemetry/latest/${encodeURIComponent(id)}`),
  history: (id) => api.get(`/telemetry/history/${encodeURIComponent(id)}`),
}
export const incidentsApi = {
  list: () => api.get('/incidents'),
  get: (id) => api.get(`/incidents/${encodeURIComponent(id)}`),
  updateStatus: (id, status) => api.patch(`/incidents/${encodeURIComponent(id)}/status`, { status }),
  analyze: (id) => api.post(`/incidents/${encodeURIComponent(id)}/ai-analysis`),
}
export const processHealthApi = {
  list: (agentId, applicationName) => api.get(`/process-health/${encodeURIComponent(agentId)}`, { params: applicationName ? { applicationName } : {} }),
}

export function errorMessage(error) {
  return error?.response?.data?.message || error?.message || 'Unable to connect to the IntelliOps backend.'
}
