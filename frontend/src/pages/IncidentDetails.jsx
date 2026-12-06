import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowLeft, ArrowRight, Bot, CheckCircle2, Clock3, GitBranch, Lightbulb, RefreshCw, Shield, Sparkles } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { applicationLogsApi, incidentsApi, errorMessage } from '../api/client'
import { Badge, EmptyState, ErrorState, Loading, Panel, PanelTitle } from '../components/ui'
import { dateTime, number } from '../utils/format'

const nextStatus = { detected: 'acknowledged', acknowledged: 'investigating', investigating: 'resolved', resolved: 'closed' }
const statusAction = { acknowledged: 'Acknowledge incident', investigating: 'Begin investigation', resolved: 'Mark as resolved', closed: 'Close incident' }
const asArray = (value) => Array.isArray(value) ? value : value ? [value] : []

export default function IncidentDetails({ refreshKey, onDataChange }) {
  const { incidentId } = useParams()
  const [incident, setIncident] = useState(null); const [events, setEvents] = useState([]); const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [action, setAction] = useState(''); const [actionError, setActionError] = useState(''); const [toast, setToast] = useState('')
  async function load() {
    setLoading(true); setError('')
    try {
      const r = await incidentsApi.get(incidentId)
      const data = r.data?.data?.incident
      const relatedEvents = asArray(data?.eventIds).filter((event) => event && typeof event === 'object')
      setIncident(data); setEvents(relatedEvents)
      const applications = [...new Set(relatedEvents.filter((e) => e.eventType === 'application' || e.applicationName).map((e) => e.applicationName).filter(Boolean))]
      if (applications.length) {
        const start = data?.startedAt ? new Date(data.startedAt).toISOString() : undefined
        const queries = applications.map((applicationName) => applicationLogsApi.list({ page: 1, limit: 100, applicationName, ...(data?.agentId ? { agentId: data.agentId } : {}), ...(start ? { from: start } : {}) }))
        const results = await Promise.allSettled(queries)
        const found = results.flatMap((result) => result.status === 'fulfilled' ? result.value.data?.data?.logs || [] : [])
        setLogs([...new Map(found.map((log) => [log._id || log.logId, log])).values()])
      } else setLogs([])
    } catch (e) { setError(errorMessage(e)) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [incidentId, refreshKey])
  function notify(message) { setToast(message); window.setTimeout(() => setToast(''), 3500) }
  async function changeStatus(status) {
    if (!window.confirm(`Change this incident to “${status}”?`)) return
    setAction('status'); setActionError('')
    try { await incidentsApi.updateStatus(incidentId, status); await load(); onDataChange?.(); notify(`Incident ${status}.`) }
    catch (e) { setActionError(errorMessage(e)) } finally { setAction('') }
  }
  async function analyze() {
    setAction('ai'); setActionError('')
    try {
      const r = await incidentsApi.analyze(incidentId)
      const generated = r.data?.data?.incident || r.data?.data || {}
      setIncident((current) => ({ ...current, ...generated }))
      notify('AI analysis generated.')
    } catch (e) { setActionError(errorMessage(e)) } finally { setAction('') }
  }
  if (loading) return <Loading label="Loading incident details…" />
  if (error || !incident) return <div className="page-stack"><Link to="/incidents" className="back-link"><ArrowLeft size={15} />Incident queue</Link>{error ? <ErrorState error={error} retry={load} /> : <EmptyState title="Incident not found" detail="This incident ID could not be found." />}</div>
  const next = nextStatus[incident.status]
  const appEvents = events.filter((e) => e.eventType === 'application' || e.applicationName)
  const metrics = { cpu: 'CPU utilization', memory: 'Memory utilization', disk: 'Disk utilization' }
  function evidenceLogs(event) {
    const ids = asArray(event.relatedLogIds).map((item) => typeof item === 'string' ? item : item?._id || item?.logId).filter(Boolean)
    const exact = logs.filter((log) => ids.includes(log._id) || ids.includes(log.logId))
    return exact.length ? exact : logs.filter((log) => !event.applicationName || log.applicationName === event.applicationName)
  }
  return <div className="page-stack"><Link to="/incidents" className="back-link"><ArrowLeft size={15} />Incident queue</Link><div className="detail-hero incident-hero"><span className={`detail-icon severity-icon ${incident.severity}`}><AlertTriangle size={22} /></span><div className="hero-copy"><div className="eyebrow">{incident.incidentId}</div><h2>{incident.title}</h2><p>{incident.description || 'No incident description was provided.'}</p></div><div className="hero-badges"><Badge value={incident.severity} kind="severity" /><Badge value={incident.status} /></div></div>
    {actionError && <ErrorState error={actionError} />}{toast && <div className="toast"><CheckCircle2 size={16} />{toast}</div>}
    <div className="details-grid"><Panel className="span-2"><PanelTitle title="Incident overview" subtitle="Evidence and details reported by IntelliOps" /><div className="incident-meta-grid"><div><span>Started</span><strong>{dateTime(incident.startedAt)}</strong></div><div><span>Last updated</span><strong>{dateTime(incident.updatedAt)}</strong></div><div><span>Agent ID</span><strong className="mono">{incident.agentId || '—'}</strong></div><div><span>Application</span><strong>{incident.applicationName || [...new Set(appEvents.map((event) => event.applicationName).filter(Boolean))].join(', ') || '—'}</strong></div><div><span>Affected components</span><strong>{(incident.affectedComponents || []).join(', ') || 'Not specified'}</strong></div></div></Panel>
      <Panel><PanelTitle title="Lifecycle" subtitle="Supported sequential status transitions" /><div className="lifecycle-current"><span className="timeline-dot active" /><div><strong>{incident.status}</strong><small>Current status</small></div></div>{next ? <button className="primary-button full-button" disabled={!!action} onClick={() => changeStatus(next)}>{action === 'status' ? <RefreshCw size={15} className="spin" /> : null}{statusAction[next]}<ArrowRight size={15} /></button> : <div className="terminal-status"><CheckCircle2 size={16} />This incident is closed.</div>}<p className="muted-small">Each status change requires confirmation. The backend enforces the transition sequence.</p></Panel>
      <Panel className="span-2"><PanelTitle title="Related events" subtitle={`${events.length} event${events.length === 1 ? '' : 's'} linked to this incident`} />{events.length ? <div className="event-list">{events.map((event, index) => { const isApp = event.eventType === 'application' || !!event.applicationName; const relatedLogs = isApp ? evidenceLogs(event) : []; return <article className="event-card" key={event._id || event.eventId || index}><span className={`severity-rail ${event.severity}`} /><div className="event-copy"><div className="event-main-line"><strong>{event.message || 'Event message unavailable'}</strong><span className="mono">{event.eventId || event._id || ''}</span></div><div className="event-tags"><span>{event.eventType || 'event'}</span><span>{event.source || '—'}</span>{isApp ? <><span>Application: {event.applicationName || '—'}</span>{event.statusCode != null && <span>HTTP {event.statusCode}</span>}{event.errorName && <span>{event.errorName}</span>}</> : <>{event.metric && <span>{metrics[event.metric] || event.metric}: {number(event.value)}{['cpu','memory','disk'].includes(event.metric) ? '%' : ''}</span>}{event.threshold != null && <span>Threshold: {number(event.threshold)}%</span>}</>}<Badge value={event.status} /></div>{isApp && <div className="event-evidence"><strong>Application evidence</strong>{relatedLogs.length ? relatedLogs.map((log) => <div className="evidence-log" key={log._id || log.logId}><div><Badge value={log.level} kind="severity" /><span>{log.applicationName}</span>{log.statusCode != null && <span>HTTP {log.statusCode}</span>}<time><Clock3 size={12} />{dateTime(log.timestamp)}</time></div><p>{log.message}</p>{log.errorName && <small>{log.errorName}</small>}{log.stackTrace && <details><summary>View stack trace</summary><pre>{log.stackTrace}</pre></details>}</div>) : <p className="muted-small">No matching stored application logs were returned for this event.</p>}{event.stackTrace && <pre>{event.stackTrace}</pre>}</div>}</div><time>{dateTime(event.timestamp)}</time></article> })}</div> : <EmptyState title="No event details available" detail="This incident has no populated related events." icon={GitBranch} />}</Panel>
      <Panel><PanelTitle title="Root cause analysis" subtitle="Rule-based analysis from incident evidence" /><div className="analysis-block"><span className="analysis-icon"><GitBranch size={17} /></span><p>{incident.rootCause || 'Rule-based analysis is not available for this incident yet.'}</p></div>{(incident.supportingEvents?.length || events.length > 0) && <div className="supporting-evidence"><strong>Supporting events</strong><ul>{(incident.supportingEvents || events.map((e) => e.message).filter(Boolean)).map((item, i) => <li key={i}>{typeof item === 'string' ? item : item.message || JSON.stringify(item)}</li>)}</ul></div>}{logs.length > 0 && <div className="supporting-evidence"><strong>Supporting application logs ({logs.length})</strong><ul>{logs.slice(0, 4).map((log) => <li key={log._id || log.logId}>{log.errorName ? `${log.errorName}: ` : ''}{log.message}</li>)}</ul></div>}</Panel>
      <Panel><PanelTitle title="Potential impact" /><div className="analysis-block"><span className="analysis-icon orange"><Shield size={17} /></span><p>{incident.impact || 'Impact details are not available for this incident yet.'}</p></div><div className="affected-list"><strong>Affected components</strong><p>{(incident.affectedComponents || []).join(', ') || 'Not specified'}</p></div></Panel>
      <Panel className="span-2"><PanelTitle title="Recommended actions" subtitle="Rule-based guidance returned by the backend" />{incident.recommendations?.length ? <ol className="recommendations">{incident.recommendations.map((item, i) => <li key={i}><span><Lightbulb size={15} /></span>{item}</li>)}</ol> : <EmptyState title="No recommendations available" detail="Recommendations may be generated from incident evidence by the backend." icon={Lightbulb} />}</Panel>
      <Panel className="span-2 ai-panel"><div className="ai-heading"><div><div className="ai-kicker"><Sparkles size={14} /> AI ASSISTED ANALYSIS</div><h3>Understand the incident</h3><p>Gemini explains the available evidence in plain language. Its analysis is advisory and does not perform remediation.</p></div><button className="ai-button" onClick={analyze} disabled={!!action}>{action === 'ai' ? <><RefreshCw size={15} className="spin" />Generating…</> : <><Bot size={16} />{incident.aiExplanation ? 'Regenerate analysis' : 'Generate AI analysis'}</>}</button></div>{incident.aiExplanation ? <div className="ai-result"><div className="ai-result-head"><span><Sparkles size={15} />Gemini generated explanation</span><small>{dateTime(incident.aiAnalysisAt)}</small></div><div className="ai-copy">{incident.aiExplanation.split('\n').map((line, i) => <p key={i}>{line || '\u00a0'}</p>)}</div></div> : <div className="ai-empty"><Bot size={17} />No AI analysis has been generated for this incident yet.</div>}</Panel>
    </div></div>
}
