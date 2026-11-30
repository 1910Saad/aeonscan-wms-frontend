import { ArrowDownToLine } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api, getApiErrorMessage } from '../api/client'
import type { LoadPalletPayload, WarehouseLocation } from '../types/api'
import { Button } from './Button'
import { Modal } from './Modal'

interface LoadPalletDialogProps {
  locations: WarehouseLocation[]
  onClose: () => void
  onLoaded: (locationCode: string) => Promise<void>
}

export function LoadPalletDialog({
  locations,
  onClose,
  onLoaded,
}: LoadPalletDialogProps) {
  const availableLocations = locations.filter(
    (location) => !location.is_transfer_point && !location.pallet,
  )
  const [form, setForm] = useState<LoadPalletPayload>({
    pallet_number: '',
    barcode: '',
    product_name: '',
    quantity: 1,
    location_code: availableLocations[0]?.code || '',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await api.post('/warehouse/load/', form)
      await onLoaded(form.location_code)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      description="Register a pallet and assign it to an available storage location."
      onClose={onClose}
      title="Load pallet"
    >
      {availableLocations.length ? (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-300" htmlFor="pallet-number">
              Pallet number
              <input
                autoFocus
                className="form-input mt-2"
                id="pallet-number"
                maxLength={64}
                onChange={(event) => setForm({ ...form, pallet_number: event.target.value })}
                required
                value={form.pallet_number}
              />
            </label>
            <label className="block text-sm font-medium text-slate-300" htmlFor="barcode">
              Barcode
              <input
                className="form-input mt-2"
                id="barcode"
                maxLength={128}
                onChange={(event) => setForm({ ...form, barcode: event.target.value })}
                required
                value={form.barcode}
              />
            </label>
          </div>
          <label className="block text-sm font-medium text-slate-300" htmlFor="product-name">
            Product name
            <input
              className="form-input mt-2"
              id="product-name"
              maxLength={200}
              onChange={(event) => setForm({ ...form, product_name: event.target.value })}
              required
              value={form.product_name}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-300" htmlFor="quantity">
              Quantity
              <input
                className="form-input mt-2"
                id="quantity"
                min={1}
                onChange={(event) =>
                  setForm({ ...form, quantity: Number(event.target.value) })
                }
                required
                type="number"
                value={form.quantity}
              />
            </label>
            <label className="block text-sm font-medium text-slate-300" htmlFor="location-code">
              Destination location
              <select
                className="form-input mt-2"
                id="location-code"
                onChange={(event) => setForm({ ...form, location_code: event.target.value })}
                required
                value={form.location_code}
              >
                {availableLocations.map((location) => (
                  <option key={location.code} value={location.code}>
                    {location.code} · Available
                  </option>
                ))}
              </select>
            </label>
          </div>
          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-200" role="alert">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
            <Button onClick={onClose} type="button" variant="ghost">
              Cancel
            </Button>
            <Button
              disabled={submitting}
              icon={<ArrowDownToLine aria-hidden="true" size={16} />}
              type="submit"
            >
              {submitting ? 'Loading pallet…' : 'Confirm load'}
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          <p className="text-sm text-slate-400">
            All storage locations are occupied. Unload a pallet before loading another.
          </p>
          <div className="flex justify-end">
            <Button onClick={onClose} variant="secondary">
              Close
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
