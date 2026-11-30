import { Activity, Battery, BatteryCharging, Clock3, RefreshCw, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api, getApiErrorMessage } from '../api/client'
import { Button } from '../components/Button'
import { PageError, PageLoader } from '../components/Feedback'
import type { Shuttle } from '../types/api'

function statusStyle(status: string) {
  if (status === 'IDLE') return 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300'
  if (status === 'MOVING') return 'border-sky-400/20 bg-sky-400/10 text-sky-300'
  return 'border-amber-400/20 bg-amber-400/10 text-amber-300'
}

export function ShuttlePage() {
  const [shuttles, setShuttles] = useState<Shuttle[] | null>(null)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const refresh = useCallback(async (showSpinner = true) => {
    if (showSpinner) setRefreshing(true)
    try {
      const { data } = await api.get<Shuttle[]>('/shuttle/')
      setShuttles(data)
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      if (showSpinner) setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    const startup = window.setTimeout(() => void refresh(false), 0)
    return () => window.clearTimeout(startup)
  }, [refresh])

  if (shuttles === null && error) return <PageError message={error} />
  if (shuttles === null) return <PageLoader label="Loading shuttle telemetry" />

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
            Fleet monitoring
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Shuttle status
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Current operating state and battery health for warehouse shuttles.
          </p>
        </div>
        <Button
          disabled={refreshing}
          icon={<RefreshCw aria-hidden="true" className={refreshing ? 'animate-spin' : ''} size={16} />}
          onClick={() => void refresh()}
          variant="secondary"
        >
          Refresh status
        </Button>
      </section>

      {error && <PageError message={error} />}

      {shuttles.length ? (
        <section aria-label="Shuttle fleet" className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {shuttles.map((shuttle) => {
            const isLowBattery = shuttle.battery_percentage < 20
            return (
              <article
                className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80"
                key={shuttle.identifier}
              >
                <div className="flex items-start justify-between border-b border-slate-800 p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-400/15 bg-sky-400/10 text-sky-300">
                      <Activity aria-hidden="true" size={21} />
                    </span>
                    <div>
                      <p className="text-xs font-medium text-slate-500">Shuttle identifier</p>
                      <h3 className="mt-0.5 text-lg font-semibold text-white">{shuttle.identifier}</h3>
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${statusStyle(shuttle.status)}`}
                  >
                    {shuttle.status.toLowerCase()}
                  </span>
                </div>

                <div className="space-y-4 p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                      <BatteryCharging aria-hidden="true" size={17} />
                      Battery charge
                    </div>
                    <span className={`text-sm font-bold tabular-nums ${isLowBattery ? 'text-rose-300' : 'text-white'}`}>
                      {shuttle.battery_percentage}%
                    </span>
                  </div>
                  <div
                    aria-label={`Battery ${shuttle.battery_percentage}%`}
                    aria-valuemax={100}
                    aria-valuemin={0}
                    aria-valuenow={shuttle.battery_percentage}
                    className="h-2.5 overflow-hidden rounded-full bg-slate-800"
                    role="progressbar"
                  >
                    <div
                      className={`h-full rounded-full transition-all ${isLowBattery ? 'bg-rose-400' : 'bg-emerald-400'}`}
                      style={{ width: `${shuttle.battery_percentage}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-[11px] text-slate-400">
                      <ShieldCheck aria-hidden="true" className="text-emerald-400" size={14} />
                      Status reported by API
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-[11px] text-slate-400">
                      {isLowBattery ? <Battery aria-hidden="true" className="text-rose-300" size={14} /> : <Clock3 aria-hidden="true" size={14} />}
                      {isLowBattery ? 'Battery attention' : 'Ready monitoring'}
                    </span>
                  </div>
                </div>
              </article>
            )
          })}
        </section>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 px-6 py-16 text-center">
          <Activity aria-hidden="true" className="mx-auto text-slate-600" size={30} />
          <h3 className="mt-4 text-base font-semibold text-slate-200">No shuttle telemetry</h3>
          <p className="mt-2 text-sm text-slate-500">
            Shuttle information will appear here when it is available from the API.
          </p>
        </div>
      )}
    </div>
  )
}
