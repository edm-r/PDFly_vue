'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { Users, Search } from 'lucide-react'
import Card from '../../../components/Card'
import PageHeader from '../../../components/PageHeader'
import { adminApi } from '../../../api/admin'

const ROLE_LABELS: Record<string, string> = {
  user: 'Utilisateur',
  support: 'Support',
  super_admin: 'Super admin',
}

export default function AdminUsers() {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')

  const { data, isPending } = useQuery({
    queryKey: ['admin', 'users', search, role],
    queryFn: () => adminApi.listUsers({ search: search || undefined, role: role || undefined }),
  })

  return (
    <main className="max-w-4xl mx-auto px-4 py-10">
      <PageHeader
        icon={Users}
        title="Utilisateurs"
        description="Liste des comptes, filtrable par role et recherchable par email."
      />

      <div className="flex gap-3 mb-6">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par email ou nom"
            className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="px-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tous les roles</option>
          <option value="user">Utilisateur</option>
          <option value="support">Support</option>
          <option value="super_admin">Super admin</option>
        </select>
      </div>

      <Card className="p-0 overflow-hidden">
        {isPending ? (
          <p className="text-sm text-slate-400 p-6">Chargement...</p>
        ) : !data || data.results.length === 0 ? (
          <p className="text-sm text-slate-400 p-6">Aucun utilisateur.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Email</th>
                <th className="text-left px-4 py-2.5 font-medium">Role</th>
                <th className="text-left px-4 py-2.5 font-medium">Palier</th>
                <th className="text-left px-4 py-2.5 font-medium">
                  Cree le
                </th>
              </tr>
            </thead>
            <tbody>
              {data.results.map((user) => (
                <tr
                  key={user.id}
                  className="border-t border-slate-100 hover:bg-slate-50"
                >
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      {user.email}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">
                    {ROLE_LABELS[user.role] ?? user.role}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 capitalize">
                    {user.subscription_plan}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">
                    {new Date(user.created_at).toLocaleDateString('fr-FR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {data && (
        <p className="text-xs text-slate-400 mt-3">
          {data.count} compte{data.count > 1 ? 's' : ''}
        </p>
      )}
    </main>
  )
}
