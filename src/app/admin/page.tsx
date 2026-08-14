'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Activity,
  TrendingUp,
} from 'lucide-react'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import SectionLabel from '../../components/SectionLabel'
import { adminApi } from '../../api/admin'

export default function AdminDashboard() {
  const { data: dashboard, isPending: dashboardPending } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: adminApi.dashboard,
    refetchInterval: 30000,
  })
  const { data: features, isPending: featuresPending } = useQuery({
    queryKey: ['admin', 'analytics', 'features'],
    queryFn: adminApi.analyticsFeatures,
  })
  const { data: map } = useQuery({
    queryKey: ['admin', 'analytics', 'map'],
    queryFn: adminApi.analyticsMap,
  })

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <PageHeader
        icon={LayoutDashboard}
        title="Tableau de bord"
        description="Vue d'ensemble de l'usage de la plateforme."
      />

      <nav className="flex gap-2 mb-8">
        <Link
          href="/admin/users"
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700"
        >
          <Users size={16} />
          Utilisateurs
        </Link>
        <Link
          href="/admin/security-logs"
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700"
        >
          <ShieldCheck size={16} />
          Journaux de securite
        </Link>
      </nav>

      {dashboardPending ? (
        <p className="text-sm text-slate-400">Chargement...</p>
      ) : dashboard ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <Card className="text-center">
            <p className="text-2xl font-semibold text-slate-900">
              {dashboard.active_operations}
            </p>
            <p className="text-xs text-slate-500 mt-1">Operations actives</p>
          </Card>
          <Card className="text-center">
            <p className="text-2xl font-semibold text-slate-900">
              {dashboard.operations_last_24h}
            </p>
            <p className="text-xs text-slate-500 mt-1">Operations (24h)</p>
          </Card>
          <Card className="text-center">
            <p className="text-2xl font-semibold text-slate-900">
              {dashboard.success_rate_last_24h ?? '-'}
              {dashboard.success_rate_last_24h !== null && '%'}
            </p>
            <p className="text-xs text-slate-500 mt-1">Taux de succes (24h)</p>
          </Card>
          <Card className="text-center">
            <p className="text-2xl font-semibold text-slate-900">
              {dashboard.signups_today}
            </p>
            <p className="text-xs text-slate-500 mt-1">Inscriptions du jour</p>
          </Card>
        </div>
      ) : null}

      {dashboard && (
        <Card className="mb-8">
          <SectionLabel>Repartition Free / Pro</SectionLabel>
          <div className="flex items-center gap-6">
            <div>
              <p className="text-xl font-semibold text-slate-900">
                {dashboard.plan_distribution.free}
              </p>
              <p className="text-xs text-slate-500">Free</p>
            </div>
            <div>
              <p className="text-xl font-semibold text-slate-900">
                {dashboard.plan_distribution.pro}
              </p>
              <p className="text-xs text-slate-500">Pro</p>
            </div>
          </div>
        </Card>
      )}

      <Card className="mb-8">
        <SectionLabel>Fonctionnalites les plus utilisees</SectionLabel>
        {featuresPending ? (
          <p className="text-sm text-slate-400">Chargement...</p>
        ) : (
          <div className="space-y-2">
            {(features?.features ?? []).map((f) => (
              <div
                key={f.module}
                className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0"
              >
                <div className="flex items-center gap-2">
                  <Activity size={14} className="text-slate-400" />
                  <span className="text-sm text-slate-700 capitalize">
                    {f.module}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  {f.started} operations - {f.completion_rate}% terminees
                </div>
              </div>
            ))}
            {features && features.features.length === 0 && (
              <p className="text-sm text-slate-400">
                Aucune operation enregistree.
              </p>
            )}
          </div>
        )}
      </Card>

      <Card>
        <SectionLabel>Repartition geographique</SectionLabel>
        {!map?.configured ? (
          <p className="text-sm text-slate-400">
            Analytics PostHog non configurees.
          </p>
        ) : map.countries.length === 0 ? (
          <p className="text-sm text-slate-400">Aucune donnee pour le moment.</p>
        ) : (
          <div className="space-y-1.5">
            {map.countries.slice(0, 10).map((c) => (
              <div
                key={c.country}
                className="flex items-center justify-between text-sm"
              >
                <span className="flex items-center gap-2 text-slate-700">
                  <TrendingUp size={14} className="text-slate-400" />
                  {c.country}
                </span>
                <span className="text-slate-500">{c.n}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </main>
  )
}
