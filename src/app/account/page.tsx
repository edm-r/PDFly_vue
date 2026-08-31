'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { UserCircle, LogOut, Monitor, Gauge, Crown, FileUp } from 'lucide-react'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import SectionLabel from '../../components/SectionLabel'
import { authClient, useSession } from '../../lib/auth-client'
import { useToastStore } from '../../store/toastStore'
import { accountApi, type QuotaStatus } from '../../api/account'

function formatMegabytes(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024))} Mo`
}

interface SessionRow {
  id: string
  token: string
  createdAt: string | Date
  ipAddress?: string | null
  userAgent?: string | null
}

export default function Account() {
  const toast = useToastStore()
  const router = useRouter()
  const { data, isPending } = useSession()
  const [sessions, setSessions] = useState<SessionRow[]>([])
  const [loadingSessions, setLoadingSessions] = useState(true)
  const [currentToken, setCurrentToken] = useState<string | null>(null)
  const [usage, setUsage] = useState<QuotaStatus | null>(null)
  const [loadingUsage, setLoadingUsage] = useState(true)

  useEffect(() => {
    if (isPending) return
    if (!data?.user) {
      router.push('/login')
      return
    }
    setCurrentToken(data.session?.token ?? null)
    authClient.listSessions().then(({ data: rows }) => {
      setSessions((rows as SessionRow[] | null) ?? [])
      setLoadingSessions(false)
    })
    accountApi
      .usage()
      .then(setUsage)
      .finally(() => setLoadingUsage(false))
  }, [isPending, data, router])

  const revoke = async (token: string) => {
    const { error } = await authClient.revokeSession({ token })
    if (error) {
      toast.add('error', 'Erreur lors de la revocation de la session.')
      return
    }
    setSessions((prev) => prev.filter((s) => s.token !== token))
    toast.add('success', 'Session revoquee.')
    if (token === currentToken) {
      router.push('/login')
    }
  }

  const signOut = async () => {
    await authClient.signOut()
    router.push('/')
    router.refresh()
  }

  if (isPending || !data?.user) {
    return null
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <PageHeader
        icon={UserCircle}
        title="Mon compte"
        description="Informations de profil et sessions actives."
      />

      <div className="space-y-6">
        <Card className="space-y-4">
          <SectionLabel>Profil</SectionLabel>
          <div className="text-sm space-y-1">
            <p className="text-slate-900 font-medium">{data.user.name}</p>
            <p className="text-slate-500">{data.user.email}</p>
          </div>
          <button
            onClick={signOut}
            className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700 font-medium"
          >
            <LogOut size={16} />
            Se deconnecter
          </button>
        </Card>

        <Card className="space-y-4">
          <SectionLabel>Utilisation</SectionLabel>
          {loadingUsage || !usage ? (
            <p className="text-sm text-slate-400">Chargement...</p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                {usage.plan === 'pro' ? (
                  <Crown size={16} className="text-blue-600" />
                ) : (
                  <Gauge size={16} className="text-slate-400" />
                )}
                <span className="text-sm font-medium text-slate-900">
                  Palier {usage.plan === 'pro' ? 'Pro' : 'Free'}
                </span>
              </div>

              {usage.plan === 'pro' ? (
                <p className="text-sm text-slate-500">
                  Operations mensuelles illimitees.
                </p>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Operations ce mois-ci</span>
                    <span className="text-slate-700 font-medium">
                      {usage.monthly_used ?? 0} / {usage.monthly_limit}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          ((usage.monthly_used ?? 0) /
                            (usage.monthly_limit || 1)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 text-sm text-slate-500">
                <FileUp size={16} className="text-slate-400 shrink-0" />
                <span>
                  Taille maximale par fichier :{' '}
                  {formatMegabytes(usage.max_file_size)}
                </span>
              </div>

              {usage.plan === 'free' && (
                <p className="text-sm text-slate-500">
                  Passez au palier Pro pour un usage illimite et des fichiers
                  plus volumineux.
                </p>
              )}
            </div>
          )}
        </Card>

        <Card className="space-y-4">
          <SectionLabel>Sessions actives</SectionLabel>
          {loadingSessions ? (
            <p className="text-sm text-slate-400">Chargement...</p>
          ) : sessions.length === 0 ? (
            <p className="text-sm text-slate-400">Aucune session active.</p>
          ) : (
            <ul className="space-y-2">
              {sessions.map((session) => (
                <li
                  key={session.id}
                  className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Monitor
                      size={16}
                      className="text-slate-400 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm text-slate-700 truncate">
                        {session.userAgent || 'Appareil inconnu'}
                        {session.token === currentToken && (
                          <span className="text-xs text-blue-600 ml-2">
                            (session actuelle)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-400">
                        {session.ipAddress || 'IP inconnue'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => revoke(session.token)}
                    className="text-xs text-red-600 hover:text-red-700 font-medium shrink-0"
                  >
                    Revoquer
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </main>
  )
}
