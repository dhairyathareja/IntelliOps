import { useEffect, useState } from 'react'
import { Search, Server, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { agentsApi, errorMessage } from '../api/client'
import { Badge, EmptyState, ErrorState, Loading, Panel, PanelTitle } from '../components/ui'
import { dateTime, relativeTime } from '../utils/format'

export default function Agents({ refreshKey }) {
  const [state, setState] = useState({ loading: true, error: '', agents: [] })
  const [query, setQuery] = useState('')
  useEffect(() => { let active = true; agentsApi.list().then((r) => active && setState({ loading: false, error: '', agents: r.data?.data?.agents || [] })).catch((e) => active && setState({ loading: false, error: errorMessage(e), agents: [] })); return () => { active = false } }, [refreshKey])
  const filtered = state.agents.filter((a) => `${a.agentId} ${a.hostname}`.toLowerCase().includes(query.toLowerCase()))
  return <div className="page-stack"><div className="welcome-row compact"><div><div className="eyebrow">FLEET MANAGEMENT</div><h2>Monitoring agents</h2><p>Registered hosts and their latest connection state.</p></div><div className="agent-count"><strong>{state.agents.length}</strong><span>registered</span></div></div>
    {state.error && <ErrorState error={state.error} />}
    <Panel><PanelTitle title="Agent inventory" subtitle="Agent details are read directly from the backend." action={<label className="search-box"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ID or hostname" /></label>} />
      {state.loading ? <Loading label="Loading registered agents…" /> : filtered.length ? <div className="table-scroll"><table><thead><tr><th>HOST</th><th>AGENT ID</th><th>STATUS</th><th>OPERATING SYSTEM</th><th>VERSION</th><th>LAST HEARTBEAT</th><th>LAST TELEMETRY</th><th /></tr></thead><tbody>{filtered.map((a) => <tr key={a.agentId}><td><Link className="host-cell" to={`/agents/${encodeURIComponent(a.agentId)}`}><span className="agent-avatar"><Server size={15} /></span><strong>{a.hostname}</strong></Link><small className="subcell">{a.ipAddress}</small></td><td className="mono">{a.agentId}</td><td><Badge value={a.status} /></td><td>{a.operatingSystem}</td><td>{a.agentVersion}</td><td title={dateTime(a.lastHeartbeat)}>{relativeTime(a.lastHeartbeat)}</td><td title={dateTime(a.lastTelemetryAt)}>{relativeTime(a.lastTelemetryAt)}</td><td><Link to={`/agents/${encodeURIComponent(a.agentId)}`} className="table-open" aria-label={`Open ${a.hostname}`}><ArrowUpRight size={16} /></Link></td></tr>)}</tbody></table></div> : <EmptyState title={query ? 'No matching agents' : 'No agents registered'} detail={query ? 'Try another agent ID or hostname.' : 'Start an agent registration flow to see hosts in this inventory.'} icon={Server} />}
    </Panel><p className="page-footnote">Search is performed locally over the agent list; the backend does not expose server-side search or pagination.</p>
  </div>
}
