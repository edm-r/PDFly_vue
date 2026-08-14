import posthog from 'posthog-js'

let initialized = false

// Cle absente (developpement sans compte PostHog reel cree) : le SDK
// n'est jamais initialise, toute fonction de ce module devient un
// no-op silencieux plutot que d'echouer ou d'exiger un mock en test.
export function initPostHog() {
  if (initialized || typeof window === 'undefined') return
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY
  if (!key) return

  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com',
    // Les pageviews sont emis manuellement (PostHogPageview, voir
    // providers.tsx) : le routeur App Router de Next.js ne recharge
    // jamais la page lors d'une navigation cote client, ce que
    // l'autocapture de pageview de PostHog ne detecte pas nativement.
    capture_pageview: false,
    person_profiles: 'identified_only',
  })
  initialized = true
}

export function isPostHogEnabled() {
  return initialized
}

export default posthog
