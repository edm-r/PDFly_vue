import { useEffect } from 'react'
import posthog, { isPostHogEnabled } from './posthog'

/**
 * Desactive les heatmaps et la lecture de session PostHog tant que le
 * composant appelant reste monte (spec 2.13 : "desactives par defaut
 * sur toute page affichant un contenu de document utilisateur", pour ne
 * jamais capturer indirectement le contenu d'un fichier traite).
 * Reactive automatiquement au demontage. Partage entre PDFViewer et
 * PageThumbnailGrid (les deux composants qui affichent un rendu reel de
 * document) plutot que duplique dans chacun.
 */
export function useDisableSessionRecording() {
  useEffect(() => {
    if (!isPostHogEnabled()) return
    posthog.stopSessionRecording()
    return () => posthog.startSessionRecording()
  }, [])
}
