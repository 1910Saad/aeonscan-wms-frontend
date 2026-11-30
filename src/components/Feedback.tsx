import { AlertCircle, CheckCircle2, LoaderCircle } from 'lucide-react'

export function PageLoader({ label = 'Loading warehouse data' }: { label?: string }) {
  return (
    <div
      aria-live="polite"
      className="flex min-h-52 flex-col items-center justify-center gap-3 text-sm text-slate-400"
      role="status"
    >
      <LoaderCircle aria-hidden="true" className="animate-spin text-emerald-400" size={24} />
      {label}
    </div>
  )
}

export function PageError({ message }: { message: string }) {
  return (
    <div
      className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200"
      role="alert"
    >
      <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0 text-rose-300" size={18} />
      <span>{message}</span>
    </div>
  )
}

export function Toast({ message, kind = 'success' }: { message: string; kind?: 'success' | 'error' }) {
  const isSuccess = kind === 'success'
  return (
    <div
      aria-live="polite"
      className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
        isSuccess
          ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200'
          : 'border-rose-400/20 bg-rose-500/10 text-rose-200'
      }`}
      role={isSuccess ? 'status' : 'alert'}
    >
      {isSuccess ? (
        <CheckCircle2 aria-hidden="true" size={17} />
      ) : (
        <AlertCircle aria-hidden="true" size={17} />
      )}
      {message}
    </div>
  )
}
