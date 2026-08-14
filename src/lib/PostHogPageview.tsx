'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import posthog, { initPostHog } from './posthog'
import { useSession } from './auth-client'

// Correspondance route -> nom de module (spec 2.13, evenement
// module_opened). Centralise ici plutot que disperse par page : ce
// composant, monte une seule fois dans providers.tsx, observe chaque
// navigation et emet page_view + module_opened (quand applicable) pour
// les 8 modules, sans qu'aucune des 8 pages n'ait besoin d'importer
// PostHog elle-meme.
const MODULE_NAMES: Record<string, string> = {
  '/merge': 'merge',
  '/watermark': 'watermark',
  '/compress': 'compress',
  '/split': 'split',
  '/rotate': 'rotate',
  '/protect': 'protect',
  '/extract': 'extract',
  '/metadata': 'metadata',
}

export default function PostHogPageview() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const hasInitialized = useRef(false)
  const identifiedUserId = useRef<string | null>(null)
  const { data: session } = useSession()

  useEffect(() => {
    if (!hasInitialized.current) {
      initPostHog()
      hasInitialized.current = true
    }
  }, [])

  useEffect(() => {
    // Reconciliation a la connexion (spec 2.13) : l'identifiant anonyme
    // par appareil, utilise jusque-la, est associe au compte une fois
    // connu. Ne s'execute qu'une fois par changement reel d'utilisateur
    // (pas a chaque re-render), centralise ici plutot que dans chaque
    // formulaire de connexion/inscription.
    if (!session?.user) {
      identifiedUserId.current = null
      return
    }
    if (identifiedUserId.current === session.user.id) return
    identifiedUserId.current = session.user.id
    posthog.identify(session.user.id, {
      role: session.user.role,
      created_at: session.user.createdAt,
    })
  }, [session?.user])

  useEffect(() => {
    if (!pathname) return
    const url = searchParams?.toString()
      ? `${pathname}?${searchParams.toString()}`
      : pathname
    posthog.capture('$pageview', { $current_url: url })

    const moduleName = MODULE_NAMES[pathname]
    if (moduleName) {
      posthog.capture('module_opened', { module: moduleName })
    }
  }, [pathname, searchParams])

  return null
}
