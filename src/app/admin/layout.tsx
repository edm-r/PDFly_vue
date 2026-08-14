'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from '../../lib/auth-client'

// Garde d'acces cote UI uniquement (redirection/masquage) : la
// veritable frontiere de securite est cote Django (accounts/permissions.py,
// HasPermission), qui rejette independamment toute requete API sans le
// role suffisant. Cette garde ne fait qu'eviter d'afficher une coquille
// d'interface a un compte qui n'y a pas acces (spec 10.2 : "un compte
// user ne doit jamais atteindre le tableau de bord"). Le bandeau
// d'impersonation est gere au niveau racine (providers.tsx), pas ici :
// il doit rester visible sur toute l'application, pas seulement sous
// /admin.
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data, isPending } = useSession()
  const router = useRouter()
  const role = data?.user?.role

  useEffect(() => {
    if (isPending) return
    if (!data?.user || (role !== 'support' && role !== 'super_admin')) {
      router.push('/')
    }
  }, [isPending, data, role, router])

  if (isPending || !data?.user) return null
  if (role !== 'support' && role !== 'super_admin') return null

  return <>{children}</>
}
