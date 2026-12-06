import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { shortDate, number } from '../utils/format'

const COLORS = { cpu: '#4278ed', memory: '#15a875', disk: '#f2a23a', networkRx: '#7b61d1', networkTx: '#df6d91' }
export function MetricChart({ data, metric, label, unit = '%' }) {
  if (!data?.length) return <div className="chart-empty">Historical data will appear when telemetry is received.</div>
  return <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><LineChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
    <CartesianGrid stroke="#edf0f4" strokeDasharray="3 4" vertical={false} />
    <XAxis dataKey="timestamp" tickFormatter={shortDate} tickLine={false} axisLine={false} tick={{ fill: '#8a94a4', fontSize: 10 }} minTickGap={32} />
    <YAxis tickLine={false} axisLine={false} tick={{ fill: '#8a94a4', fontSize: 10 }} width={38} />
    <Tooltip labelFormatter={shortDate} formatter={(value) => [`${number(value)}${unit}`, label]} contentStyle={{ borderRadius: 9, border: '1px solid #e7ebf0', fontSize: 12 }} />
    <Line type="monotone" dataKey={`metrics.${metric}`} name={label} stroke={COLORS[metric]} strokeWidth={2.4} dot={false} activeDot={{ r: 4 }} connectNulls />
  </LineChart></ResponsiveContainer></div>
}
export function MetricBar({ label, value, unit = '%', color = 'blue', hint }) {
  const numeric = Number(value)
  return <div className="metric-row"><div className="metric-row-head"><span title={hint}>{label}</span><strong>{value == null ? '—' : `${number(value)}${unit}`}</strong></div><div className="meter"><span className={`meter-${numeric >= 90 ? 'red' : color}`} style={{ width: `${Math.min(100, Math.max(0, numeric || 0))}%` }} /></div></div>
}
