import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Activity, AlignLeft, Bell, ChevronLeft, ChevronRight, ClipboardList, LayoutDashboard, Menu, Radio, RefreshCw, Server, X } from 'lucide-react'
import { BackendPill } from './ui'

const nav = [
  { label: 'Overview', to: '/', icon: LayoutDashboard },
  { label: 'Agents', to: '/agents', icon: Server },
  { label: 'Infrastructure', to: '/monitoring', icon: Activity },
  { label: 'Incidents', to: '/incidents', icon: Bell },
  { label: 'Application logs', to: '/logs', icon: AlignLeft },
]
const titles = { '/': 'Overview', '/agents': 'Agents', '/monitoring': 'Infrastructure monitoring', '/incidents': 'Incidents', '/logs': 'Application logs' }

export default function Layout({ backendOnline, onRefresh, refreshing, children }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const title = location.pathname.startsWith('/agents/') ? 'Agent details' : location.pathname.startsWith('/incidents/') ? 'Incident details' : titles[location.pathname] || 'IntelliOps'
  const closeMobile = () => setMobileOpen(false)
  return <div className="app-shell">
    {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={closeMobile} />}
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Radio size={19} strokeWidth={2.4} /></div>{!collapsed && <div className="brand-name">Intelli<span>Ops</span><small>INFRASTRUCTURE CLOUD</small></div>}<button className="mobile-close" onClick={closeMobile} aria-label="Close menu"><X size={18} /></button></div>
      {!collapsed && <div className="nav-label">WORKSPACE</div>}
      <nav>{nav.map(({ label, to, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} title={collapsed ? label : undefined} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={closeMobile}><Icon size={18} /><span>{label}</span>{label === 'Incidents' && <span className="nav-pip" />}</NavLink>)}</nav>
      <div className="sidebar-bottom">{!collapsed && <div className="sidebar-status"><span className="status-dot" />Monitoring active<small>Connected services update as data arrives</small></div>}<button className="collapse-button" onClick={() => setCollapsed(!collapsed)} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span>Collapse menu</span></>}</button></div>
    </aside>
    <main className="main-shell"><header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20} /></button><div className="page-heading"><div className="crumb">INTELLIOPS <ChevronRight size={12} /> OPERATIONS</div><h1>{title}</h1></div><div className="top-actions"><BackendPill online={backendOnline} /><button className={`icon-button ${refreshing ? 'is-refreshing' : ''}`} title="Refresh data" aria-label="Refresh data" onClick={onRefresh}><RefreshCw size={17} /></button><div className="top-divider" /><span className="date-label">Live workspace</span></div></header><div className="page-content">{children}</div><footer className="footer"><span>IntelliOps <b>·</b> Infrastructure operations</span><span>Monitoring the signals that matter</span></footer></main>
  </div>
}
