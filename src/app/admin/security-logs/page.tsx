'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import Card from '../../../components/Card'
import PageHeader from '../../../components/PageHeader'
import { adminApi } from '../../../api/admin'

export default function AdminSecurityLogs() {
  const [action, setAction] = useState('')

  const { data, isPending } = useQuery({
    queryKey: ['admin', 'security-logs', action],
    queryFn: () => adminApi.securityLogs({ action: action || undefined }),
  })

  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <PageHeader
        icon={ShieldCheck}
        title="Journaux de securite"
        description="Historique immuable des actions sensibles (connexions, changements de role, revocations, impersonations)."
      />

      <select
        value={action}
        onChange={(e) => setAction(e.target.value)}
        className="mb-6 px-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">Toutes les actions</option>
        <option value="user.role_changed">Changement de role</option>
        <option value="user.session_revoked">Revocation de session</option>
        <option value="user.impersonated">Impersonation</option>
        <option value="admin.access_denied_repeated">
          Acces refuse repete
        </option>
      </select>

      <Card className="p-0 overflow-hidden">
        {isPending ? (
          <p className="text-sm text-slate-400 p-6">Chargement...</p>
        ) : !data || data.results.length === 0 ? (
          <p className="text-sm text-slate-400 p-6">Aucune entree.</p>
        ) : (
          <ul>
            {data.results.map((entry) => (
              <li
                key={entry.id}
                className="px-4 py-3 border-t border-slate-100 first:border-0 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-900">
                    {entry.action}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(entry.created_at).toLocaleString('fr-FR')}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {entry.actor_email ?? 'systeme'}
                  {entry.target_id && ` -> ${entry.target_type} ${entry.target_id}`}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </main>
  )
}
