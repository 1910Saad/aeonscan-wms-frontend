import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  label: string
  value: string | number
  detail: string
  icon: LucideIcon
  tone?: 'green' | 'red' | 'blue' | 'amber'
}

const tones = {
  green: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/15',
  red: 'bg-rose-400/10 text-rose-300 ring-rose-400/15',
  blue: 'bg-sky-400/10 text-sky-300 ring-sky-400/15',
  amber: 'bg-amber-400/10 text-amber-300 ring-amber-400/15',
}

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = 'blue',
}: StatCardProps) {
  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg shadow-black/10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-400">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
        </div>
        <span className={`rounded-xl p-3 ring-1 ${tones[tone]}`}>
          <Icon aria-hidden="true" size={20} />
        </span>
      </div>
      <p className="mt-3 text-xs text-slate-500">{detail}</p>
    </article>
  )
}
