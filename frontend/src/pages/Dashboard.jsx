import { useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Cpu, HardDrive, MemoryStick, Network, Server, ShieldAlert, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { agentsApi, errorMessage, incidentsApi, telemetryApi } from '../api/client'
import { MetricBar } from '../components/Charts'
import { Badge, EmptyState, ErrorState, Loading, Panel, PanelTitle } from '../components/ui'
import { dateTime, relativeTime, titleCase } from '../utils/format'

export default function Dashboard({ refreshKey }) {
  const [state, setState] = useState({ loading: true, error: '', agents: [], incidents: [], latest: [], agentsAvailable: false, incidentsAvailable: false })
  useEffect(() => {
    let active = true
    async function load() {
      setState((s) => ({ ...s, loading: true, error: '' }))
      const [agentResult, incidentResult] = await Promise.allSettled([agentsApi.list(), incidentsApi.list()])
      const agents = agentResult.status === 'fulfilled' ? agentResult.value.data?.data?.agents || [] : []
      const incidents = incidentResult.status === 'fulfilled' ? incidentResult.value.data?.data?.incidents || [] : incidentResult.reason?.response?.status === 404 ? [] : []
      const telemetryResults = await Promise.allSettled(agents.map((agent) => telemetryApi.latest(agent.agentId)))
      const latest = telemetryResults.flatMap((r) => r.status === 'fulfilled' ? [r.value.data?.data?.telemetry].filter(Boolean) : [])
      const incidentsUnavailable = incidentResult.status === 'rejected' && incidentResult.reason?.response?.status !== 404
      const errors = [agentResult.status === 'rejected' ? errorMessage(agentResult.reason) : '', incidentsUnavailable ? errorMessage(incidentResult.reason) : ''].filter(Boolean)
      if (active) setState({ loading: false, error: errors.join(' · '), agents, incidents, latest, agentsAvailable: agentResult.status === 'fulfilled', incidentsAvailable: !incidentsUnavailable })
    }
    load()
    return () => { active = false }
  }, [refreshKey])
  const summary = useMemo(() => {
    const active = state.incidents.filter((i) => !['resolved', 'closed'].includes(i.status))
    return [
      { label: 'Registered agents', value: state.agentsAvailable ? state.agents.length : '—', icon: Server, tone: 'blue', detail: state.agentsAvailable ? `${state.agents.filter((a) => a.status === 'online').length} reporting online` : 'Data unavailable' },
      { label: 'Online agents', value: state.agentsAvailable ? state.agents.filter((a) => a.status === 'online').length : '—', icon: Network, tone: 'green', detail: state.agentsAvailable ? `${state.agents.filter((a) => a.status === 'offline').length} currently offline` : 'Data unavailable' },
      { label: 'Active incidents', value: state.incidentsAvailable ? active.length : '—', icon: ShieldAlert, tone: 'amber', detail: state.incidentsAvailable ? `${active.filter((i) => i.severity === 'critical').length} critical` : 'Data unavailable' },
      { label: 'Critical incidents', value: state.incidentsAvailable ? active.filter((i) => i.severity === 'critical').length : '—', icon: TriangleAlert, tone: 'red', detail: state.incidentsAvailable ? 'Require immediate attention' : 'Data unavailable' },
    ]
  }, [state.agents, state.incidents])
  const metricRecords = state.latest.slice().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
  const newest = metricRecords[0]
  const recentIncidents = state.incidents.slice().sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt)).slice(0, 5)
  return <div className="page-stack">
    <div className="welcome-row"><div><div className="eyebrow"><span className="live-pulse" />SYSTEM OVERVIEW</div><h2>Infrastructure at a glance</h2><p>Understand service health, investigate incidents, and see what needs attention.</p></div><div className="updated-note"><span>Latest signal</span><strong>{newest ? relativeTime(newest.timestamp) : 'Waiting for telemetry'}</strong></div></div>
    {state.error && <ErrorState error={state.error} />}
    {state.loading ? <div className="summary-grid">{[1,2,3,4].map((n) => <div className="summary-card skeleton-card" key={n} />)}</div> : <div className="summary-grid">{summary.map(({ label, value, icon: Icon, tone, detail }) => <div className="summary-card" key={label}><div className={`summary-icon ${tone}`}><Icon size={18} /></div><div className="summary-label">{label}</div><div className="summary-value">{value}</div><div className="summary-detail">{detail}</div><span className="card-accent" /></div>)}</div>}
    <div className="dashboard-grid">
      <Panel className="span-2"><PanelTitle title="Infrastructure snapshot" subtitle={newest ? `Most recent telemetry · ${dateTime(newest.timestamp)}` : 'Latest received resource metrics'} action={<Link className="subtle-link" to="/monitoring">Explore metrics <ArrowRight size={14} /></Link>} />
        {!state.loading && !newest ? <EmptyState title={state.agentsAvailable ? 'No telemetry received' : 'Telemetry unavailable'} detail={state.agentsAvailable ? 'Start a registered agent to see real CPU, memory, disk, and network readings.' : 'Agent data could not be fetched from the backend.'} icon={Network} /> : <div className="snapshot-grid">{[{ label: 'CPU utilization', metric: 'cpu', icon: Cpu, color: 'blue' }, { label: 'Memory utilization', metric: 'memory', icon: MemoryStick, color: 'green' }, { label: 'Disk utilization', metric: 'disk', icon: HardDrive, color: 'amber' }].map(({ label, metric, icon: Icon, color }) => <div className="snapshot-item" key={metric}><div className="snapshot-title"><span><Icon size={15} />{label}</span></div><MetricBar label="Utilization" value={newest?.metrics?.[metric]} color={color} /></div>)}<div className="snapshot-item network-snapshot"><div className="snapshot-title"><span><Network size={15} />Network activity</span></div><div className="network-numbers"><div><ArrowDownRight size={15} /><span>Received</span><strong>{newest?.metrics?.networkRx ?? '—'}</strong></div><div><ArrowUpRight size={15} /><span>Transmitted</span><strong>{newest?.metrics?.networkTx ?? '—'}</strong></div></div><small>Raw values as reported by the agent</small></div></div>}
      </Panel>
      <Panel><PanelTitle title="Agent health" subtitle={`${state.agents.length} registered`} action={<Link className="icon-link" to="/agents">View all <ArrowRight size={15} /></Link>} />
        {state.loading ? <Loading /> : !state.agentsAvailable ? <EmptyState title="Agent data unavailable" detail="Couldn’t load the agent inventory from the backend." icon={Server} /> : state.agents.length ? <div className="compact-list">{state.agents.slice(0, 5).map((a) => <Link className="agent-line" to={`/agents/${encodeURIComponent(a.agentId)}`} key={a.agentId}><span className={`agent-avatar ${a.status === 'online' ? 'online' : ''}`}><Server size={15} /></span><span className="agent-line-info"><strong>{a.hostname}</strong><small>{a.agentId}</small></span><span className={`status-dot ${a.status}`} title={a.status} /></Link>)}</div> : <EmptyState title="No agents registered" detail="Register an agent and connect it to begin monitoring." icon={Server} />}
      </Panel>
      <Panel className="span-2"><PanelTitle title="Recent incidents" subtitle="Latest issues detected across monitored services" action={<Link className="icon-link" to="/incidents">All incidents <ArrowRight size={15} /></Link>} />
        {state.loading ? <Loading /> : !state.incidentsAvailable ? <EmptyState title="Incident data unavailable" detail="Couldn’t load incidents from the backend." icon={ShieldAlert} /> : recentIncidents.length ? <div className="incident-list">{recentIncidents.map((i) => <Link className="incident-row" to={`/incidents/${encodeURIComponent(i.incidentId)}`} key={i.incidentId}><span className={`severity-rail ${i.severity}`} /><div className="incident-main"><div><strong>{i.title}</strong><span className="incident-id">{i.incidentId}</span></div><p>{(i.affectedComponents || []).join(' · ') || i.description || 'No description provided'}</p></div><Badge value={i.severity} kind="severity" /><Badge value={i.status} /><time>{relativeTime(i.startedAt)}</time><ArrowRight className="row-arrow" size={15} /></Link>)}</div> : <EmptyState title="No incidents detected" detail="When the backend detects an abnormal condition, it will appear here." icon={ShieldAlert} />}
      </Panel>
      <Panel><PanelTitle title="Signal coverage" subtitle="Latest available data" />{state.loading ? <Loading /> : <div className="coverage-stats"><div><span>Agents reporting</span><strong>{state.agentsAvailable ? <>{state.agents.filter((a) => a.status === 'online').length}<small> / {state.agents.length}</small></> : '—'}</strong></div><div><span>Telemetry samples</span><strong>{state.agentsAvailable ? metricRecords.length : '—'}</strong></div><div><span>Open incidents</span><strong>{state.incidentsAvailable ? state.incidents.filter((i) => !['resolved','closed'].includes(i.status)).length : '—'}</strong></div><p>Coverage reflects data returned by the connected backend.</p></div>}</Panel>
    </div>
  </div>
}
