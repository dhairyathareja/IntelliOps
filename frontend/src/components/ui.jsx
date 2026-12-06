import { AlertCircle, Check, ChevronRight, LoaderCircle, Server, WifiOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import { titleCase } from '../utils/format'

export function Panel({ children, className = '', ...props }) { return <section className={`panel ${className}`} {...props}>{children}</section> }
export function PanelTitle({ title, subtitle, action }) { return <div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div> }
export function Badge({ value, kind = 'status' }) { const token = String(value || 'unknown').toLowerCase(); return <span className={`badge ${kind}-${token}`}>{kind === 'severity' && <i />}{titleCase(token)}</span> }
export function EmptyState({ title, detail, icon: Icon = Server }) { return <div className="empty-state"><span className="empty-icon"><Icon size={19} /></span><strong>{title}</strong><p>{detail}</p></div> }
export function Loading({ label = 'Loading data…' }) { return <div className="loading"><LoaderCircle size={19} className="spin" />{label}</div> }
export function ErrorState({ error, retry }) { return <div className="error-state"><AlertCircle size={19} /><div><strong>Couldn’t load this data</strong><p>{error}</p>{retry && <button className="text-button" onClick={retry}>Try again</button>}</div></div> }
export function BackendPill({ online }) { return <span className={`connection ${online ? 'connected' : 'disconnected'}`}><i />{online ? 'Backend connected' : 'Backend unavailable'}</span> }
export function LinkRow({ to, children }) { return <Link className="link-row" to={to}>{children}<ChevronRight size={16} /></Link> }
export function OfflineNotice() { return <div className="inline-notice"><WifiOff size={16} /> Data will appear here when the backend is reachable and monitoring agents are sending telemetry.</div> }
export function SuccessIcon() { return <Check size={15} /> }
