import { useEffect, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, FileText, Search } from 'lucide-react'
import { applicationLogsApi, errorMessage } from '../api/client'
import { Badge, EmptyState, ErrorState, Loading, Panel, PanelTitle } from '../components/ui'
import { dateTime } from '../utils/format'

const pageSize = 25
const levels = ['info', 'warn', 'error', 'fatal']

export default function ApplicationLogs() {
  const [filters, setFilters] = useState({ level: '', applicationName: '', agentId: '', search: '', from: '', to: '' })
  const [options, setOptions] = useState({ applications: [], agents: [] })
  const [page, setPage] = useState(1)
  const [retryKey, setRetryKey] = useState(0)
  const [state, setState] = useState({ loading: true, error: '', logs: [], pagination: null })
  const [expanded, setExpanded] = useState({})
  useEffect(() => {
    let active = true
    applicationLogsApi.list({ page: 1, limit: 100 }).then((r) => {
      if (!active) return
      const logs = r.data?.data?.logs || []
      setOptions({ applications: [...new Set(logs.map((l) => l.applicationName).filter(Boolean))].sort(), agents: [...new Set(logs.map((l) => l.agentId).filter(Boolean))].sort() })
    }).catch(() => {})
    return () => { active = false }
  }, [])
  useEffect(() => {
    let active = true
    setState((s) => ({ ...s, loading: true, error: '' }))
    const timer = window.setTimeout(() => {
      const params = { page, limit: pageSize }
      Object.entries(filters).forEach(([key, value]) => {
        if (!value) return
        params[key] = key === 'from' ? `${value}T00:00:00.000Z` : key === 'to' ? `${value}T23:59:59.999Z` : value
      })
      applicationLogsApi.list(params).then((r) => {
        if (!active) return
        const data = r.data?.data || {}
        setState({ loading: false, error: '', logs: data.logs || [], pagination: data.pagination || null })
      }).catch((e) => active && setState({ loading: false, error: errorMessage(e), logs: [], pagination: null }))
    }, filters.search ? 300 : 0)
    return () => { active = false; window.clearTimeout(timer) }
  }, [filters, page, retryKey])
  function updateFilter(key, value) { setPage(1); setExpanded({}); setFilters((current) => ({ ...current, [key]: value })) }
  const pagination = state.pagination

  return <div className="page-stack"><div className="welcome-row compact"><div><div className="eyebrow">APPLICATION OBSERVABILITY</div><h2>Application logs</h2><p>Search stored application events and inspect their request and error context.</p></div></div>
    <Panel><PanelTitle title="Log explorer" subtitle={pagination ? `${pagination.total.toLocaleString()} matching records` : 'Filter and inspect application log records'} action={<div className="logs-count"><FileText size={15} />{pagination ? `Page ${pagination.page} of ${Math.max(pagination.totalPages, 1)}` : 'Database records'}</div>} />
      <div className="log-filters"><label className="search-box log-search"><Search size={15} /><input value={filters.search} onChange={(e) => updateFilter('search', e.target.value)} placeholder="Search message or error name" /></label><select className="filter-select" value={filters.level} onChange={(e) => updateFilter('level', e.target.value)}><option value="">All levels</option>{levels.map((level) => <option key={level} value={level}>{level.toUpperCase()}</option>)}</select><select className="filter-select" value={filters.applicationName} onChange={(e) => updateFilter('applicationName', e.target.value)}><option value="">All applications</option>{options.applications.map((app) => <option key={app} value={app}>{app}</option>)}</select><select className="filter-select" value={filters.agentId} onChange={(e) => updateFilter('agentId', e.target.value)}><option value="">All agents</option>{options.agents.map((agent) => <option key={agent} value={agent}>{agent}</option>)}</select><label className="date-filter"><span>From</span><input type="date" value={filters.from} onChange={(e) => updateFilter('from', e.target.value)} /></label><label className="date-filter"><span>To</span><input type="date" value={filters.to} onChange={(e) => updateFilter('to', e.target.value)} /></label></div>
      {state.error && <ErrorState error={state.error} retry={() => setRetryKey((key) => key + 1)} />}
      {state.loading ? <Loading label="Loading application logs…" /> : state.logs.length ? <><div className="table-scroll log-table-scroll"><table className="log-table"><thead><tr><th>TIMESTAMP</th><th>APPLICATION</th><th>AGENT ID</th><th>LEVEL</th><th>MESSAGE</th><th>HTTP</th><th>ERROR</th><th>SOURCE</th><th /></tr></thead><tbody>{state.logs.map((log) => <><tr className={`log-row level-${log.level}`} key={log._id || log.logId}><td className="log-timestamp">{dateTime(log.timestamp)}</td><td>{log.applicationName || '—'}</td><td className="mono">{log.agentId || '—'}</td><td><span className={`log-level ${log.level}`}>{String(log.level || 'unknown').toUpperCase()}</span></td><td className="log-message" title={log.message}>{log.message || '—'}</td><td>{log.statusCode ?? '—'}</td><td>{log.errorName || '—'}</td><td>{log.source || '—'}</td><td><button className="expand-log" aria-label={`${expanded[log._id || log.logId] ? 'Hide' : 'Show'} details`} aria-expanded={!!expanded[log._id || log.logId]} onClick={() => setExpanded((v) => ({ ...v, [log._id || log.logId]: !v[log._id || log.logId] }))}><ChevronDown size={15} /></button></td></tr>{expanded[log._id || log.logId] && <tr className="log-detail-row" key={`${log._id || log.logId}-details`}><td colSpan="9"><div className="log-detail-grid"><div><span>Full message</span><p>{log.message || '—'}</p></div><div><span>Request</span><p>{[log.method, log.route].filter(Boolean).join(' ') || '—'}</p></div><div><span>Environment</span><p>{log.environment || '—'}</p></div><div><span>Source</span><p>{log.source || '—'}</p></div>{log.stackTrace && <div className="stack-trace"><span>Stack trace</span><pre>{log.stackTrace}</pre></div>}</div></td></tr>}</>)}</tbody></table></div><div className="pagination-bar"><span>Showing {((pagination?.page || page) - 1) * pageSize + 1}–{Math.min((pagination?.page || page) * pageSize, pagination?.total || 0)} of {pagination?.total ?? state.logs.length} logs</span><div><button className="secondary-button" disabled={(pagination?.page || page) <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}><ChevronLeft size={14} />Previous</button><button className="secondary-button" disabled={(pagination?.page || page) >= (pagination?.totalPages || 1)} onClick={() => setPage((p) => p + 1)}>Next<ChevronRight size={14} /></button></div></div></> : <EmptyState title="No application logs found" detail="Try adjusting your filters, or check back after an agent submits application logs." icon={FileText} />}
    </Panel><p className="page-footnote">Results come from stored application log records. Expand a row to view stack traces and request details.</p>
  </div>
}
