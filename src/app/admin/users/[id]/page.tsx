'use client'

import { useParams, useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { UserCircle, ShieldAlert, LogOut, UserCog } from 'lucide-react'
import Card from '../../../../components/Card'
import PageHeader from '../../../../components/PageHeader'
import SectionLabel from '../../../../components/SectionLabel'
import { adminApi } from '../../../../api/admin'
import { authClient, useSession } from '../../../../lib/auth-client'
import { useToastStore } from '../../../../store/toastStore'

const ROLES = ['user', 'support', 'super_admin'] as const

export default function AdminUserDetail() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const toast = useToastStore()
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const isSuperAdmin = session?.user?.role === 'super_admin'

  const { data: user, isPending } = useQuery({
    queryKey: ['admin', 'users', id],
    queryFn: () => adminApi.getUser(id),
  })

  const roleMutation = useMutation({
    mutationFn: (role: string) => adminApi.updateRole(id, role),
    onSuccess: () => {
      toast.add('success', 'Role mis a jour.')
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', id] })
    },
    onError: () => toast.add('error', 'Erreur lors de la mise a jour du role.'),
  })

  const revokeMutation = useMutation({
    mutationFn: () => adminApi.revokeSessions(id),
    onSuccess: (data) => {
      toast.add(
        'success',
        `${data.revoked_count} session(s) revoquee(s).`
      )
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', id] })
    },
    onError: () => toast.add('error', 'Erreur lors de la revocation.'),
  })

  const impersonateMutation = useMutation({
    mutationFn: () => adminApi.impersonate(id),
    onSuccess: async () => {
      // Django autorise et journalise (spec 8, avant l'ouverture de la
      // session) ; l'ouverture effective de la session revient a Better
      // Auth, seul systeme habilite a en creer une valide.
      await authClient.admin.impersonateUser({ userId: id })
      router.push('/')
      router.refresh()
    },
    onError: () => toast.add('error', "Erreur lors de l'impersonation."),
  })

  if (isPending) {
    return <main className="max-w-2xl mx-auto px-4 py-10">Chargement...</main>
  }
  if (!user) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-10">
        Utilisateur introuvable.
      </main>
    )
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <PageHeader
        icon={UserCircle}
        title={user.name}
        description={user.email}
      />

      <div className="space-y-6">
        <Card className="space-y-4">
          <SectionLabel>Role</SectionLabel>
          {isSuperAdmin ? (
            <div className="flex gap-2">
              {ROLES.map((r) => (
                <button
                  key={r}
                  onClick={() => roleMutation.mutate(r)}
                  disabled={roleMutation.isPending || user.role === r}
                  className={[
                    'px-3 py-2 rounded-lg text-sm font-medium border transition-colors',
                    user.role === r
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300',
                  ].join(' ')}
                >
                  {r}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-700">{user.role}</p>
          )}
          <p className="text-xs text-slate-400">
            Palier : {user.subscription_plan} - {user.operation_count}{' '}
            operation(s) au total.
          </p>
        </Card>

        <Card className="space-y-4">
          <SectionLabel>Sessions actives</SectionLabel>
          {user.sessions.length === 0 ? (
            <p className="text-sm text-slate-400">Aucune session active.</p>
          ) : (
            <ul className="space-y-2">
              {user.sessions.map((s) => (
                <li key={s.id} className="text-sm text-slate-600">
                  {s.user_agent || 'Appareil inconnu'} - {s.ip_address || 'IP inconnue'}
                </li>
              ))}
            </ul>
          )}
          {isSuperAdmin && user.sessions.length > 0 && (
            <button
              onClick={() => revokeMutation.mutate()}
              disabled={revokeMutation.isPending}
              className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700 font-medium"
            >
              <LogOut size={16} />
              Revoquer toutes les sessions
            </button>
          )}
        </Card>

        {isSuperAdmin && (
          <Card className="space-y-3">
            <SectionLabel>Impersonation</SectionLabel>
            <p className="text-xs text-slate-500">
              Ouvre une session au nom de cet utilisateur, pour reproduire
              un probleme signale. Action journalisee et signalee par un
              bandeau permanent tant qu'elle reste active.
            </p>
            <button
              onClick={() => impersonateMutation.mutate()}
              disabled={impersonateMutation.isPending}
              className="flex items-center gap-2 text-sm text-amber-700 hover:text-amber-800 font-medium"
            >
              <ShieldAlert size={16} />
              Impersonner cet utilisateur
            </button>
          </Card>
        )}

        {!isSuperAdmin && (
          <p className="text-xs text-slate-400 flex items-center gap-2">
            <UserCog size={14} />
            Lecture seule : la modification de role, la revocation de
            session et l'impersonation sont reservees au role super_admin.
          </p>
        )}
      </div>
    </main>
  )
}
