import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Copy, Plus, Search, Server, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { API_BASE_URL, agentsApi, errorMessage } from '../api/client'
import { Badge, EmptyState, ErrorState, Loading, Panel, PanelTitle } from '../components/ui'
import { dateTime, relativeTime } from '../utils/format'

const emptyForm = { hostname: '', ipAddress: '', operatingSystem: '', agentVersion: '' }

export default function Agents({ refreshKey }) {
  const [state, setState] = useState({ loading: true, error: '', agents: [] })
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [credentials, setCredentials] = useState(null)
  const [copied, setCopied] = useState(false)
  const [toast, setToast] = useState('')

  async function loadAgents() {
    setState((s) => ({ ...s, loading: true, error: '' }))
    try {
      const r = await agentsApi.list()
      setState({ loading: false, error: '', agents: r.data?.data?.agents || [] })
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: errorMessage(e) }))
    }
  }
  useEffect(() => { loadAgents() }, [refreshKey])

  const filtered = state.agents.filter((a) => `${a.agentId} ${a.hostname}`.toLowerCase().includes(query.toLowerCase()))
  async function register(event) {
    event.preventDefault()
    setSaving(true); setFormError('')
    try {
      const r = await agentsApi.register(form)
      const created = r.data?.data
      if (!created?.agentId || !created?.apiKey) throw new Error('The registration response did not include the generated credentials.')
      setCredentials(created)
      setShowForm(false)
      setForm(emptyForm)
      setToast('Agent registered successfully. It will appear online after its first heartbeat.')
      await loadAgents()
      window.setTimeout(() => setToast(''), 5000)
    } catch (e) { setFormError(errorMessage(e)) } finally { setSaving(false) }
  }
  const apiUrl = API_BASE_URL
  const configText = credentials ? `AGENT_ID=${credentials.agentId}\nAPI_KEY=${credentials.apiKey}\nAPI_URL=${apiUrl}\nAPPLICATION_NAME=your-application\nAPPLICATION_LOG_PATH=/path/to/application.log\nAPPLICATION_ENVIRONMENT=production\nPROCESS_APPLICATION_NAME=your-application\nPROCESS_MATCH=your-process-name\nPROCESS_MONITOR_INTERVAL=10000\nHEALTH_CHECK_URL=https://your-application/health\nHEALTH_CHECK_INTERVAL=15000` : ''
  async function copyConfig() {
    try { await navigator.clipboard.writeText(configText); setCopied(true); window.setTimeout(() => setCopied(false), 2500) }
    catch { setFormError('Clipboard access is unavailable. Select and copy the configuration manually.') }
  }

  return <div className="page-stack">
    <div className="welcome-row compact"><div><div className="eyebrow">FLEET MANAGEMENT</div><h2>Monitoring agents</h2><p>Registered hosts and their latest connection state.</p></div><div className="agent-actions"><div className="agent-count"><strong>{state.agents.length}</strong><span>registered</span></div><button className="primary-button" onClick={() => { setShowForm(true); setFormError('') }}><Plus size={15} />Add new agent</button></div></div>
    {toast && <div className="toast"><Check size={16} />{toast}</div>}
    {state.error && <ErrorState error={state.error} retry={loadAgents} />}
    {credentials && <Panel className="credentials-panel"><div className="credentials-heading"><div><div className="eyebrow">SAVE THESE CREDENTIALS</div><h3>Agent registered: {credentials.hostname}</h3><p>The API key is shown only now. Save it securely; it will not be returned by the agent list or detail APIs. Registration does not mean the agent is online. Its status changes after the first heartbeat.</p></div><button className="icon-button" onClick={() => setCredentials(null)} aria-label="Dismiss credentials"><X size={16} /></button></div><div className="credentials-code"><code>{configText}</code><button className="secondary-button" onClick={copyConfig}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy configuration'}</button></div><div className="configuration-guidance"><strong>Configuration guidance</strong><span><b>API_URL</b> should point to the IntelliOps backend reachable by this host.</span><span><b>APPLICATION_NAME</b>, <b>APPLICATION_LOG_PATH</b>, and <b>APPLICATION_ENVIRONMENT</b> enable application log collection.</span><span><b>PROCESS_APPLICATION_NAME</b> and <b>PROCESS_MATCH</b> enable process monitoring; set the interval in milliseconds.</span><span><b>HEALTH_CHECK_URL</b> and <b>HEALTH_CHECK_INTERVAL</b> enable application health checks.</span></div></Panel>}
    <Panel><PanelTitle title="Agent inventory" subtitle="Agent details are read directly from the backend." action={<label className="search-box"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ID or hostname" /></label>} />
      {state.loading ? <Loading label="Loading registered agents…" /> : filtered.length ? <div className="table-scroll"><table><thead><tr><th>HOST</th><th>AGENT ID</th><th>STATUS</th><th>OPERATING SYSTEM</th><th>VERSION</th><th>LAST HEARTBEAT</th><th>LAST TELEMETRY</th><th /></tr></thead><tbody>{filtered.map((a) => <tr key={a.agentId}><td><Link className="host-cell" to={`/agents/${encodeURIComponent(a.agentId)}`}><span className="agent-avatar"><Server size={15} /></span><strong>{a.hostname}</strong></Link><small className="subcell">{a.ipAddress}</small></td><td className="mono">{a.agentId}</td><td><Badge value={a.status} /></td><td>{a.operatingSystem}</td><td>{a.agentVersion}</td><td title={dateTime(a.lastHeartbeat)}>{relativeTime(a.lastHeartbeat)}</td><td title={dateTime(a.lastTelemetryAt)}>{relativeTime(a.lastTelemetryAt)}</td><td><Link to={`/agents/${encodeURIComponent(a.agentId)}`} className="table-open" aria-label={`Open ${a.hostname}`}><ArrowUpRight size={16} /></Link></td></tr>)}</tbody></table></div> : <EmptyState title={query ? 'No matching agents' : 'No agents registered'} detail={query ? 'Try another agent ID or hostname.' : 'Register an agent to see it in this inventory.'} icon={Server} />}
    </Panel><p className="page-footnote">Search is performed locally over the agent list; the backend does not expose server-side search or pagination.</p>
    {showForm && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowForm(false) }}><section className="registration-modal" role="dialog" aria-modal="true" aria-labelledby="register-title"><div className="modal-heading"><div><div className="eyebrow">FLEET MANAGEMENT</div><h3 id="register-title">Add new agent</h3><p>Register a host with the IntelliOps backend.</p></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Close registration"><X size={16} /></button></div><form onSubmit={register}><div className="registration-fields">{[['hostname','Hostname'],['ipAddress','IP address'],['operatingSystem','Operating system'],['agentVersion','Agent version']].map(([key,label]) => <label key={key}><span>{label}</span><input required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={label} /></label>)}</div>{formError && <div className="form-error">{formError}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Registering…' : 'Register agent'}</button></div></form></section></div>}
  </div>
}
