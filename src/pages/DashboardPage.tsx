import {
  ArrowDownToLine,
  ArrowRight,
  BatteryCharging,
  Boxes,
  MapPinned,
  PackageCheck,
  Warehouse,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { PageError, PageLoader } from '../components/Feedback'
import { StatCard } from '../components/StatCard'
import type {
  OccupancyHistory,
  Shuttle,
  WarehouseMapResponse,
  WarehouseStats,
} from '../types/api'

const OccupancyChart = lazy(() => import('../components/OccupancyChart'))

interface DashboardData {
  stats: WarehouseStats
  locations: WarehouseMapResponse['locations']
  shuttles: Shuttle[]
  history: OccupancyHistory[]
}

export function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function loadDashboard() {
      try {
        const [stats, warehouse, shuttles, history] = await Promise.all([
          api.get<WarehouseStats>('/dashboard/summary/'),
          api.get<WarehouseMapResponse>('/warehouse/map/'),
          api.get<Shuttle[]>('/shuttle/'),
          api.get<OccupancyHistory[]>('/dashboard/occupancy-history/'),
        ])
        if (active) {
          setData({
            stats: stats.data,
            locations: warehouse.data.locations,
            shuttles: shuttles.data,
            history: history.data,
          })
          setError('')
        }
      } catch (loadError) {
        if (active) setError(getApiErrorMessage(loadError))
      }
    }
    void loadDashboard()
    return () => {
      active = false
    }
  }, [])

  if (!data && error) return <PageError message={error} />
  if (!data) return <PageLoader label="Loading operations overview" />

  const recentPallets = data.locations
    .flatMap((location) =>
      location.pallet
        ? [{ ...location.pallet, locationCode: location.code }]
        : [],
    )
    .sort(
      (first, second) =>
        new Date(second.created_at).getTime() - new Date(first.created_at).getTime(),
    )
    .slice(0, 5)
  const shuttle = data.shuttles[0]

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-800 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.12),transparent_45%),linear-gradient(115deg,#101a2b,#0d1523)] p-6 sm:flex-row sm:items-center sm:px-8 sm:py-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
            Warehouse intelligence
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Operations at a glance
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Live capacity, pallet movements, and equipment readiness across your warehouse.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
            to="/warehouse"
          >
            <MapPinned aria-hidden="true" size={16} />
            Open warehouse
          </Link>
          {user?.role === 'ADMIN' && (
            <Link
              className="hidden items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 sm:inline-flex"
              to="/warehouse"
              state={{ openLoad: true }}
            >
              <ArrowDownToLine aria-hidden="true" size={16} />
              Load pallet
            </Link>
          )}
        </div>
      </section>

      <section aria-label="Warehouse statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          detail="Storage bays excluding transfer point A1"
          icon={Warehouse}
          label="Storage locations"
          tone="blue"
          value={24}
        />
        <StatCard
          detail="Active pallet placements"
          icon={PackageCheck}
          label="Occupied"
          tone="red"
          value={data.stats.occupied_locations}
        />
        <StatCard
          detail="Ready for incoming pallets"
          icon={Boxes}
          label="Available"
          tone="green"
          value={data.stats.free_locations}
        />
        <StatCard
          detail="Current storage utilization"
          icon={MapPinned}
          label="Occupancy"
          tone="amber"
          value={`${data.stats.occupancy_percentage.toFixed(1)}%`}
        />
      </section>

      {error && <PageError message={error} />}

      <section className="grid gap-5 xl:grid-cols-[1.4fr_0.85fr]">
        <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-white">Occupancy trend</p>
              <p className="mt-1 text-xs text-slate-500">Daily storage utilization · last 7 days</p>
            </div>
            <span className="rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              History
            </span>
          </div>
          {data.history.length ? (
            <Suspense
              fallback={
                <div className="mt-5 flex h-60 items-center justify-center text-sm text-slate-500">
                  Loading occupancy chart…
                </div>
              }
            >
              <OccupancyChart history={data.history} />
            </Suspense>
          ) : (
            <div className="mt-5 flex h-60 items-center justify-center rounded-xl border border-dashed border-slate-800 text-sm text-slate-500">
              No occupancy history is available yet.
            </div>
          )}
        </article>

        <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-white">Shuttle readiness</p>
              <p className="mt-1 text-xs text-slate-500">Equipment status from live telemetry</p>
            </div>
            <BatteryCharging aria-hidden="true" className="text-emerald-300" size={19} />
          </div>
          {shuttle ? (
            <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">{shuttle.identifier}</span>
                <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  {shuttle.status.toLowerCase()}
                </span>
              </div>
              <div className="mt-5 flex items-center justify-between text-xs">
                <span className="text-slate-500">Battery</span>
                <span className="font-semibold tabular-nums text-slate-200">
                  {shuttle.battery_percentage}%
                </span>
              </div>
              <div
                aria-label={`Battery ${shuttle.battery_percentage}%`}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={shuttle.battery_percentage}
                className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800"
                role="progressbar"
              >
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all"
                  style={{ width: `${shuttle.battery_percentage}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-slate-800 p-5 text-sm text-slate-500">
              No shuttle telemetry is available.
            </div>
          )}
          <Link
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-300 hover:text-emerald-200"
            to="/shuttle"
          >
            View shuttle details <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </article>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4 sm:px-6">
          <div>
            <h3 className="text-sm font-semibold text-white">Recent pallet inventory</h3>
            <p className="mt-1 text-xs text-slate-500">Latest pallets currently in storage</p>
          </div>
          <Link
            className="text-xs font-semibold text-emerald-300 hover:text-emerald-200"
            to="/warehouse"
          >
            View all locations <ArrowRight aria-hidden="true" className="ml-1 inline" size={14} />
          </Link>
        </div>
        {recentPallets.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-slate-950/40 text-[10px] uppercase tracking-[0.14em] text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Pallet number</th>
                  <th className="px-6 py-3 font-semibold">Product</th>
                  <th className="px-6 py-3 font-semibold">Barcode</th>
                  <th className="px-6 py-3 font-semibold">Quantity</th>
                  <th className="px-6 py-3 font-semibold">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {recentPallets.map((pallet) => (
                  <tr className="transition hover:bg-slate-800/30" key={pallet.pallet_number}>
                    <td className="whitespace-nowrap px-6 py-3.5 font-semibold text-slate-200">
                      {pallet.pallet_number}
                    </td>
                    <td className="px-6 py-3.5 text-slate-400">{pallet.product_name}</td>
                    <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs text-slate-500">
                      {pallet.barcode}
                    </td>
                    <td className="px-6 py-3.5 tabular-nums text-slate-300">{pallet.quantity}</td>
                    <td className="px-6 py-3.5">
                      <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-300">
                        {pallet.locationCode}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No pallets are currently in storage.
          </div>
        )}
      </section>
    </div>
  )
}
