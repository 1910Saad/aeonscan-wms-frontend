import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  CircleHelp,
  Clock3,
  Package,
  RefreshCw,
  RotateCcw,
  Warehouse,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/Button'
import { PageError, PageLoader, Toast } from '../components/Feedback'
import { LoadPalletDialog } from '../components/LoadPalletDialog'
import { UnloadConfirmation } from '../components/UnloadConfirmation'
import type { WarehouseLocation, WarehouseMapResponse, WarehouseStats } from '../types/api'

const columns = ['A', 'B', 'C', 'D', 'E']

function locationStatus(location: WarehouseLocation | undefined) {
  if (!location) return 'not configured'
  if (location.is_transfer_point) return 'transfer point'
  return location.pallet ? 'occupied' : 'free'
}

export function WarehousePage() {
  const { user } = useAuth()
  const currentLocation = useLocation()
  const navigate = useNavigate()
  const [locations, setLocations] = useState<WarehouseLocation[]>([])
  const [stats, setStats] = useState<WarehouseStats | null>(null)
  const [selectedCode, setSelectedCode] = useState('')
  const [selectedDetail, setSelectedDetail] = useState<WarehouseLocation | null>(null)
  const [initialLoading, setInitialLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loadDialogOpen, setLoadDialogOpen] = useState(false)
  const [unloadDialogOpen, setUnloadDialogOpen] = useState(false)
  const selectedCodeRef = useRef('')
  const canOperate = user?.role === 'ADMIN' || user?.role === 'TECHNICIAN'

  const refreshWarehouse = useCallback(async (showSpinner = true) => {
    if (showSpinner) setRefreshing(true)
    const detailCode = selectedCodeRef.current
    try {
      const [mapResponse, statsResponse, detailResponse] = await Promise.all([
        api.get<WarehouseMapResponse>('/warehouse/map/'),
        api.get<WarehouseStats>('/warehouse/stats/'),
        detailCode
          ? api.get<WarehouseLocation>(`/warehouse/locations/${detailCode}/`)
          : Promise.resolve(null),
      ])
      setLocations(mapResponse.data.locations)
      setStats(statsResponse.data)
      if (detailResponse && selectedCodeRef.current === detailCode) {
        setSelectedDetail(detailResponse.data)
      }
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setInitialLoading(false)
      if (showSpinner) setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    const startup = window.setTimeout(() => void refreshWarehouse(false), 0)
    const timer = window.setInterval(() => void refreshWarehouse(), 5000)
    return () => {
      window.clearTimeout(startup)
      window.clearInterval(timer)
    }
  }, [refreshWarehouse])

  const routeRequestedLoad =
    (currentLocation.state as { openLoad?: boolean } | null)?.openLoad === true

  function closeLoadDialog() {
    setLoadDialogOpen(false)
    if (routeRequestedLoad) {
      navigate('/warehouse', { replace: true, state: null })
    }
  }

  const locationsByCode = useMemo(
    () => new Map(locations.map((location) => [location.code, location])),
    [locations],
  )

  function selectLocation(code: string) {
    selectedCodeRef.current = code
    setSelectedCode(code)
    setSelectedDetail(null)
    setSuccess('')
    void refreshWarehouse()
  }

  async function handleLoaded(code: string) {
    selectedCodeRef.current = code
    setSelectedCode(code)
    closeLoadDialog()
    setSuccess(`Pallet loaded into ${code}.`)
    await refreshWarehouse()
  }

  async function handleUnloaded() {
    const code = selectedCode
    setUnloadDialogOpen(false)
    setSuccess(`Pallet unloaded from ${code} and returned to transfer point A1.`)
    await refreshWarehouse()
  }

  const selectedLocation =
    selectedDetail || locationsByCode.get(selectedCode) || null

  if (initialLoading) return <PageLoader label="Loading warehouse map" />

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
            Storage intelligence
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Warehouse map
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Select any location to inspect its current status and pallet details.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-2 text-xs text-slate-500">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Live · 5 sec updates
          </span>
          <Button
            disabled={refreshing}
            icon={<RefreshCw aria-hidden="true" className={refreshing ? 'animate-spin' : ''} size={15} />}
            onClick={() => void refreshWarehouse()}
            variant="secondary"
          >
            Refresh
          </Button>
          {canOperate && (
            <Button
              icon={<ArrowDownToLine aria-hidden="true" size={16} />}
              onClick={() => setLoadDialogOpen(true)}
            >
              Load pallet
            </Button>
          )}
        </div>
      </section>

      {error && <PageError message={error} />}
      {success && <Toast message={success} />}

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.75fr)]">
        <article className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Storage grid</h3>
              <p className="mt-1 text-xs text-slate-500">25 locations · A1 transfer point · 24 storage bays</p>
            </div>
            {stats && (
              <span className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-1.5 text-xs text-slate-400">
                <strong className="font-semibold text-white">{stats.occupied_locations}</strong> occupied
                <span className="mx-2 text-slate-700">/</span>
                <strong className="font-semibold text-emerald-300">{stats.free_locations}</strong> free
              </span>
            )}
          </div>

          <div className="mt-6 overflow-x-auto pb-2">
            <div className="min-w-[530px]">
              <div className="grid grid-cols-[34px_repeat(5,minmax(0,1fr))] gap-2 sm:gap-3">
                <span aria-hidden="true" />
                {columns.map((column) => (
                  <span
                    className="pb-1 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-slate-600"
                    key={column}
                  >
                    {column}
                  </span>
                ))}
                {Array.from({ length: 5 }, (_, rowIndex) => {
                  const row = rowIndex + 1
                  return [
                    <span
                      className="flex items-center justify-center text-xs font-semibold text-slate-600"
                      key={`row-${row}`}
                    >
                      {row}
                    </span>,
                    ...columns.map((column) => {
                      const code = `${column}${row}`
                      const location = locationsByCode.get(code)
                      const isSelected = selectedCode === code
                      const isTransfer = Boolean(location?.is_transfer_point)
                      const isOccupied = Boolean(location?.pallet)
                      const accessibleName = `${code}, ${locationStatus(location)}${
                        location?.pallet ? `, ${location.pallet.pallet_number}` : ''
                      }`
                      return (
                        <button
                          aria-label={accessibleName}
                          aria-pressed={isSelected}
                          className={`group relative flex min-h-[78px] flex-col items-start justify-between overflow-hidden rounded-xl border p-2.5 text-left transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:min-h-[92px] sm:p-3 ${
                            isTransfer
                              ? 'border-amber-400/40 bg-amber-400/10 text-amber-100 hover:border-amber-300/70 hover:bg-amber-400/15'
                              : isOccupied
                                ? 'border-rose-400/25 bg-rose-500/10 text-rose-100 hover:border-rose-300/60 hover:bg-rose-500/15'
                                : location
                                  ? 'border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-100 hover:border-emerald-300/60 hover:bg-emerald-400/10'
                                  : 'cursor-not-allowed border-slate-800 bg-slate-950/40 text-slate-600'
                          } ${isSelected ? 'ring-2 ring-white/80 ring-offset-2 ring-offset-slate-950' : ''}`}
                          disabled={!location}
                          key={code}
                          onClick={() => selectLocation(code)}
                          type="button"
                        >
                          <span className="flex w-full items-center justify-between">
                            <span className="text-sm font-bold tracking-wide">{code}</span>
                            {isTransfer ? (
                              <RotateCcw aria-hidden="true" size={15} />
                            ) : isOccupied ? (
                              <Package aria-hidden="true" size={15} />
                            ) : location ? (
                              <Check aria-hidden="true" size={15} />
                            ) : (
                              <CircleHelp aria-hidden="true" size={15} />
                            )}
                          </span>
                          <span className="w-full truncate text-[10px] font-medium opacity-70">
                            {location?.pallet
                              ? location.pallet.pallet_number
                              : isTransfer
                                ? 'TRANSFER'
                                : location
                                  ? 'FREE'
                                  : 'N/A'}
                          </span>
                          {isSelected && (
                            <span className="absolute inset-x-0 bottom-0 h-0.5 bg-white/70" />
                          )}
                        </button>
                      )
                    }),
                  ]
                })}
              </div>
            </div>
          </div>

          <div aria-label="Location status legend" className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-800 pt-4">
            <span className="inline-flex items-center gap-2 text-xs text-slate-400">
              <span className="h-2.5 w-2.5 rounded-sm border border-emerald-400/30 bg-emerald-400/40" />
              Free storage
            </span>
            <span className="inline-flex items-center gap-2 text-xs text-slate-400">
              <span className="h-2.5 w-2.5 rounded-sm border border-rose-400/30 bg-rose-400/40" />
              Occupied
            </span>
            <span className="inline-flex items-center gap-2 text-xs text-slate-400">
              <span className="h-2.5 w-2.5 rounded-sm border border-amber-400/40 bg-amber-400/40" />
              Transfer point
            </span>
          </div>
        </article>

        <aside className="rounded-2xl border border-slate-800 bg-slate-900/80">
          <div className="border-b border-slate-800 px-5 py-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Location inspector
            </p>
            <h3 className="mt-1 text-lg font-semibold text-white">
              {selectedLocation ? selectedLocation.code : 'Select a location'}
            </h3>
          </div>
          {selectedLocation ? (
            <div className="space-y-5 p-5">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    selectedLocation.is_transfer_point
                      ? 'bg-amber-400/10 text-amber-300'
                      : selectedLocation.pallet
                        ? 'bg-rose-400/10 text-rose-300'
                        : 'bg-emerald-400/10 text-emerald-300'
                  }`}
                >
                  {selectedLocation.is_transfer_point ? (
                    <RotateCcw aria-hidden="true" size={20} />
                  ) : (
                    <Warehouse aria-hidden="true" size={20} />
                  )}
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    {selectedLocation.is_transfer_point
                      ? 'Transfer point'
                      : selectedLocation.pallet
                        ? 'Occupied storage'
                        : 'Available storage'}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Row {selectedLocation.row} · Column {selectedLocation.column}
                  </p>
                </div>
              </div>

              {selectedLocation.pallet ? (
                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">
                    Pallet details
                  </p>
                  <Detail label="Pallet number" value={selectedLocation.pallet.pallet_number} />
                  <Detail label="Product" value={selectedLocation.pallet.product_name} />
                  <Detail label="Barcode" value={selectedLocation.pallet.barcode} />
                  <Detail label="Quantity" value={String(selectedLocation.pallet.quantity)} />
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-500">Added to inventory</span>
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <Clock3 aria-hidden="true" size={13} />
                      {new Date(selectedLocation.pallet.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-800 p-4 text-sm text-slate-500">
                  {selectedLocation.is_transfer_point
                    ? 'A1 is the warehouse transfer point and is not a storage destination.'
                    : 'This location is free and ready for pallet storage.'}
                </div>
              )}

              {canOperate && selectedLocation.pallet && !selectedLocation.is_transfer_point && (
                <Button
                  className="w-full"
                  icon={<ArrowUpFromLine aria-hidden="true" size={16} />}
                  onClick={() => setUnloadDialogOpen(true)}
                  variant="danger"
                >
                  Unload pallet
                </Button>
              )}
              {canOperate && !selectedLocation.pallet && !selectedLocation.is_transfer_point && (
                <Button
                  className="w-full"
                  icon={<ArrowDownToLine aria-hidden="true" size={16} />}
                  onClick={() => setLoadDialogOpen(true)}
                >
                  Load into {selectedLocation.code}
                </Button>
              )}
            </div>
          ) : (
            <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-slate-950 text-slate-500">
                <Package aria-hidden="true" size={21} />
              </span>
              <p className="mt-4 text-sm font-medium text-slate-300">Location details appear here</p>
              <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                Choose a bay in the warehouse grid to inspect its status and pallet information.
              </p>
            </div>
          )}
        </aside>
      </section>

      <div className="flex items-center gap-2 text-xs text-slate-600">
        <Clock3 aria-hidden="true" size={13} />
        Warehouse data refreshes automatically every five seconds.
      </div>

      {(loadDialogOpen || routeRequestedLoad) && canOperate && (
        <LoadPalletDialog
          locations={locations}
          onClose={closeLoadDialog}
          onLoaded={handleLoaded}
        />
      )}
      {unloadDialogOpen && selectedLocation && (
        <UnloadConfirmation
          location={selectedLocation}
          onClose={() => setUnloadDialogOpen(false)}
          onUnloaded={handleUnloaded}
        />
      )}
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 text-xs">
      <span className="shrink-0 text-slate-500">{label}</span>
      <span className="break-all text-right font-medium text-slate-200">{value}</span>
    </div>
  )
}
