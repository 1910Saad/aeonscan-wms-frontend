import { ArrowUpFromLine, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { api, getApiErrorMessage } from '../api/client'
import type { WarehouseLocation } from '../types/api'
import { Button } from './Button'
import { Modal } from './Modal'

interface UnloadConfirmationProps {
  location: WarehouseLocation
  onClose: () => void
  onUnloaded: () => Promise<void>
}

export function UnloadConfirmation({
  location,
  onClose,
  onUnloaded,
}: UnloadConfirmationProps) {
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function confirmUnload() {
    setError('')
    setSubmitting(true)
    try {
      await api.post('/warehouse/unload/', { location_code: location.code })
      await onUnloaded()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      description={`The pallet from ${location.code} will be removed from active storage and returned to transfer point A1.`}
      onClose={onClose}
      title="Confirm pallet unload"
    >
      <div className="flex gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
        <TriangleAlert aria-hidden="true" className="mt-0.5 shrink-0 text-amber-300" size={19} />
        <div>
          <p className="text-sm font-semibold text-slate-100">
            {location.pallet?.pallet_number}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {location.pallet?.product_name} · {location.pallet?.quantity} units
          </p>
        </div>
      </div>
      {error && (
        <p className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-200" role="alert">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="ghost">
          Keep pallet
        </Button>
        <Button
          disabled={submitting}
          icon={<ArrowUpFromLine aria-hidden="true" size={16} />}
          onClick={() => void confirmUnload()}
          variant="danger"
        >
          {submitting ? 'Unloading…' : 'Confirm unload'}
        </Button>
      </div>
    </Modal>
  )
}
