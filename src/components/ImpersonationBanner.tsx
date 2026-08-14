'use client'

import { useRouter } from 'next/navigation'
import { ShieldAlert } from 'lucide-react'
import { useSession, authClient } from '../lib/auth-client'

// spec 2.12 : "signalee par un bandeau visible et permanent dans
// l'interface tant que la session d'impersonation est active". Place
// dans providers.tsx (racine de l'app, toutes les pages) plutot que
// dans le layout admin uniquement : le but meme de l'impersonation est
// que le super_admin quitte le tableau de bord pour utiliser
// l'application comme l'utilisateur cible, le bandeau doit donc rester
// visible partout, pas seulement sous /admin.
export default function ImpersonationBanner() {
  const { data } = useSession()
  const router = useRouter()
  const isImpersonating = Boolean(
    (data?.session as { impersonatedBy?: string } | undefined)
      ?.impersonatedBy
  )

  if (!isImpersonating) return null

  const stopImpersonating = async () => {
    await authClient.admin.stopImpersonating()
    router.push('/admin')
    router.refresh()
  }

  return (
    <div className="sticky top-0 z-50 bg-amber-500 text-white px-4 py-2.5 flex items-center justify-center gap-3 text-sm font-medium">
      <ShieldAlert size={16} />
      Session d'impersonation active - vous agissez au nom d'un autre
      utilisateur.
      <button
        onClick={stopImpersonating}
        className="underline hover:no-underline"
      >
        Arreter l'impersonation
      </button>
    </div>
  )
}
