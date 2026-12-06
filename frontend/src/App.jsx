import { useCallback, useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { agentsApi } from './api/client'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Agents from './pages/Agents'
import AgentDetails from './pages/AgentDetails'
import Monitoring from './pages/Monitoring'
import Incidents from './pages/Incidents'
import IncidentDetails from './pages/IncidentDetails'
import ApplicationLogs from './pages/ApplicationLogs'

export default function App() {
  const [refreshKey, setRefreshKey] = useState(0)
  const [backendOnline, setBackendOnline] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const refresh = useCallback(() => { setRefreshing(true); setRefreshKey((key) => key + 1); setTimeout(() => setRefreshing(false), 550) }, [])
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === 'visible') refresh() }, 30000)
    return () => clearInterval(timer)
  }, [refresh])
  useEffect(() => { let active = true; agentsApi.list().then(() => active && setBackendOnline(true)).catch(() => active && setBackendOnline(false)); return () => { active = false } }, [refreshKey])
  return <Layout backendOnline={backendOnline} onRefresh={refresh} refreshing={refreshing}><Routes>
    <Route path="/" element={<Dashboard refreshKey={refreshKey} />} />
    <Route path="/agents" element={<Agents refreshKey={refreshKey} />} />
    <Route path="/agents/:agentId" element={<AgentDetails refreshKey={refreshKey} />} />
    <Route path="/monitoring" element={<Monitoring refreshKey={refreshKey} />} />
    <Route path="/incidents" element={<Incidents refreshKey={refreshKey} />} />
    <Route path="/incidents/:incidentId" element={<IncidentDetails refreshKey={refreshKey} onDataChange={refresh} />} />
    <Route path="/logs" element={<ApplicationLogs />} />
    <Route path="*" element={<div className="not-found"><h2>Page not found</h2><a href="/">Return to overview</a></div>} />
  </Routes></Layout>
}
