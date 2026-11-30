import { Pencil, Plus, Shield, Trash2, UserRoundCog, UserRoundPlus } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth/useAuth'
import type { ManagedUser, UserRole } from '../types/api'
import { Button } from '../components/Button'
import { Modal } from '../components/Modal'
import { PageError, PageLoader, Toast } from '../components/Feedback'

interface UserForm {
  username: string
  role: 'AUDITOR' | 'TECHNICIAN'
  password: string
  is_active: boolean
}

const blankForm: UserForm = {
  username: '',
  role: 'TECHNICIAN',
  password: '',
  is_active: true,
}

const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Admin',
  AUDITOR: 'Auditor',
  TECHNICIAN: 'Technician',
}

export function UsersPage() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<ManagedUser[] | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null)
  const [form, setForm] = useState<UserForm>(blankForm)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const loadUsers = useCallback(async () => {
    try {
      const { data } = await api.get<ManagedUser[]>('/users/')
      setUsers(data)
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    }
  }, [])

  useEffect(() => {
    const startup = window.setTimeout(() => void loadUsers(), 0)
    return () => window.clearTimeout(startup)
  }, [loadUsers])

  function openCreateForm() {
    setSelectedUser(null)
    setForm(blankForm)
    setFormError('')
    setFormOpen(true)
  }

  function openEditForm(target: ManagedUser) {
    setSelectedUser(target)
    setForm({
      username: target.username,
      role: target.role === 'AUDITOR' ? 'AUDITOR' : 'TECHNICIAN',
      password: '',
      is_active: target.is_active,
    })
    setFormError('')
    setFormOpen(true)
  }

  async function submitUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    setSubmitting(true)
    try {
      const payload: Record<string, string | boolean> = {
        username: form.username.trim(),
        is_active: form.is_active,
      }
      if (!selectedUser || selectedUser.role !== 'ADMIN') {
        payload.role = form.role
      }
      if (form.password) payload.password = form.password
      if (selectedUser) {
        await api.patch(`/users/${selectedUser.id}/`, payload)
      } else {
        await api.post('/users/', payload)
      }
      setFormOpen(false)
      setSuccess(selectedUser ? 'User account updated.' : 'User account created.')
      await loadUsers()
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteUser() {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try {
      await api.delete(`/users/${deleteTarget.id}/`)
      setSuccess(`${deleteTarget.username} access removed.`)
      setDeleteTarget(null)
      await loadUsers()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setDeleting(false)
    }
  }

  if (!users && error) return <PageError message={error} />
  if (!users) return <PageLoader label="Loading user accounts" />

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
            Access control
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            User management
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Manage operator accounts and assign least-privilege warehouse roles.
          </p>
        </div>
        <Button icon={<Plus aria-hidden="true" size={17} />} onClick={openCreateForm}>
          Add user
        </Button>
      </section>

      {error && <PageError message={error} />}
      {success && <Toast message={success} />}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-emerald-300">
              <Shield aria-hidden="true" size={17} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-white">Operator accounts</h3>
              <p className="mt-0.5 text-xs text-slate-500">{users.length} accounts</p>
            </div>
          </div>
        </div>
        {users.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-950/40 text-[10px] uppercase tracking-[0.14em] text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">User</th>
                  <th className="px-6 py-3 font-semibold">Role</th>
                  <th className="px-6 py-3 font-semibold">Access</th>
                  <th className="px-6 py-3 font-semibold">Added</th>
                  <th className="px-6 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {users.map((account) => {
                  const isCurrentUser = account.id === currentUser?.id
                  return (
                    <tr className="transition hover:bg-slate-800/30" key={account.id}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-xs font-bold text-slate-300">
                            {account.username.slice(0, 2).toUpperCase()}
                          </span>
                          <span>
                            <span className="block font-semibold text-slate-200">
                              {account.username}
                              {isCurrentUser && (
                                <span className="ml-2 rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                                  You
                                </span>
                              )}
                            </span>
                            <span className="mt-0.5 block text-xs text-slate-600">
                              Account #{account.id}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="rounded-full border border-sky-400/15 bg-sky-400/5 px-2.5 py-1 text-xs font-medium text-sky-200">
                          {roleLabels[account.role]}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 text-xs ${account.is_active ? 'text-emerald-300' : 'text-slate-500'}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${account.is_active ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                          {account.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-500">
                        {account.date_joined
                          ? new Date(account.date_joined).toLocaleDateString()
                          : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-1">
                          <button
                            aria-label={`Edit ${account.username}`}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-emerald-300"
                            onClick={() => openEditForm(account)}
                            type="button"
                          >
                            <Pencil aria-hidden="true" size={16} />
                          </button>
                          {!isCurrentUser && (
                            <button
                              aria-label={`Remove ${account.username}`}
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300"
                              onClick={() => setDeleteTarget(account)}
                              type="button"
                            >
                              <Trash2 aria-hidden="true" size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-14 text-center text-sm text-slate-500">
            No operator accounts were returned by the API.
          </div>
        )}
      </section>

      {formOpen && (
        <Modal
          description="Only auditor and technician roles can be assigned to managed accounts."
          onClose={() => setFormOpen(false)}
          title={selectedUser ? `Edit ${selectedUser.username}` : 'Create user'}
        >
          <form className="space-y-4" onSubmit={submitUser}>
            <label className="block text-sm font-medium text-slate-300" htmlFor="managed-username">
              Username
              <input
                autoFocus
                autoComplete="off"
                className="form-input mt-2"
                id="managed-username"
                maxLength={150}
                onChange={(event) => setForm({ ...form, username: event.target.value })}
                required
                value={form.username}
              />
            </label>
            {!selectedUser || selectedUser.role !== 'ADMIN' ? (
              <label className="block text-sm font-medium text-slate-300" htmlFor="managed-role">
                Role
                <select
                  className="form-input mt-2"
                  id="managed-role"
                  onChange={(event) =>
                    setForm({
                      ...form,
                      role: event.target.value === 'AUDITOR' ? 'AUDITOR' : 'TECHNICIAN',
                    })
                  }
                  value={form.role}
                >
                  <option value="AUDITOR">Auditor · read-only oversight</option>
                  <option value="TECHNICIAN">Technician · warehouse operations</option>
                </select>
              </label>
            ) : (
              <div className="rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-sm text-slate-400">
                Role <span className="ml-2 font-semibold text-slate-200">Admin</span>
              </div>
            )}
            <label className="block text-sm font-medium text-slate-300" htmlFor="managed-password">
              {selectedUser ? 'Reset password' : 'Temporary password'}
              <input
                autoComplete="new-password"
                className="form-input mt-2"
                id="managed-password"
                minLength={8}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                required={!selectedUser}
                type="password"
                value={form.password}
              />
              {selectedUser && (
                <span className="mt-1.5 block text-xs font-normal text-slate-500">
                  Leave blank to keep the current password.
                </span>
              )}
            </label>
            {selectedUser && selectedUser.id !== currentUser?.id && (
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  checked={form.is_active}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-950 accent-emerald-400"
                  onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
                  type="checkbox"
                />
                Account access is active
              </label>
            )}
            {formError && (
              <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-200" role="alert">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
              <Button onClick={() => setFormOpen(false)} type="button" variant="ghost">
                Cancel
              </Button>
              <Button
                disabled={submitting}
                icon={selectedUser ? <UserRoundCog aria-hidden="true" size={16} /> : <UserRoundPlus aria-hidden="true" size={16} />}
                type="submit"
              >
                {submitting ? 'Saving…' : selectedUser ? 'Save changes' : 'Create account'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <Modal
          description="This removes the user's access to warehouse operations."
          onClose={() => setDeleteTarget(null)}
          title="Remove user access?"
        >
          <p className="text-sm text-slate-300">
            Remove <strong className="text-white">{deleteTarget.username}</strong> from AeonScan WMS?
            This action cannot be undone.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button onClick={() => setDeleteTarget(null)} variant="ghost">
              Cancel
            </Button>
            <Button disabled={deleting} onClick={() => void deleteUser()} variant="danger">
              {deleting ? 'Removing…' : 'Remove access'}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
