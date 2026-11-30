import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { OccupancyHistory } from '../types/api'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(
    new Date(`${value}T00:00:00`),
  )
}

export default function OccupancyChart({ history }: { history: OccupancyHistory[] }) {
  return (
    <div className="mt-5 h-60 w-full">
      <ResponsiveContainer height="100%" width="100%">
        <LineChart data={history} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
          <CartesianGrid stroke="#1e293b" strokeDasharray="3 5" vertical={false} />
          <XAxis
            axisLine={false}
            dataKey="date"
            tick={{ fill: '#64748b', fontSize: 11 }}
            tickFormatter={formatDate}
            tickLine={false}
          />
          <YAxis
            axisLine={false}
            domain={[0, 24]}
            tick={{ fill: '#64748b', fontSize: 11 }}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: 10,
              color: '#e2e8f0',
            }}
            formatter={(value) => [`${value} bays`, 'Occupied']}
            labelFormatter={(label) => formatDate(String(label))}
          />
          <Line
            activeDot={{ r: 5, fill: '#34d399', stroke: '#064e3b' }}
            dataKey="occupied_count"
            dot={{ r: 3, fill: '#34d399', strokeWidth: 0 }}
            name="Occupied"
            stroke="#34d399"
            strokeWidth={2.5}
            type="monotone"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
