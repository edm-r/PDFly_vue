import { useCallback, useState } from 'react'
import type { AxiosError } from 'axios'
import client from '../api/client'
import { triggerBlobDownload } from '../utils/download'

interface Options<Args extends unknown[]> {
  moduleKey: string
  // Fonction plutot que valeur figee : certains modules ne connaissent
  // le nom de fichier/le type reels qu'au moment de l'appel, pas a la
  // configuration du hook - ex. compress (bascule entre un .pdf unique
  // et une archive .zip) ou split/extract (nom propre a chaque fichier
  // individuel, recu ici via les memes arguments que `downloadFn`).
  filename: string | ((...args: Args) => string)
  downloadType?:
    | 'single'
    | 'archive'
    | ((...args: Args) => 'single' | 'archive')
  onSuccess: () => void
  onError: (message: string) => void
}

/**
 * Encapsule le telechargement d'un resultat d'operation desormais
 * reserve aux utilisateurs connectes (spec : le traitement PDF reste
 * accessible anonymement, seul le telechargement du resultat requiert
 * une session valide - le lien est alors aussi envoye par email).
 *
 * Generique sur les arguments de `downloadFn` (`Args`) : la plupart des
 * modules ne telechargent qu'avec un operationId, mais le decoupage et
 * l'extraction exposent aussi un telechargement par fichier individuel
 * (operationId + outputId) - `getOperationId` isole lequel de ces
 * arguments identifie l'operation a rattacher au compte (POST /api/core/
 * operations/<id>/claim) une fois la pop-up de connexion validee.
 *
 * Sur un 401 (`code: 'auth_required'`, core.utils.check_download_
 * authorized), ouvre AuthModal au lieu d'afficher une erreur ; une fois
 * connecte, rattache l'operation (ce qui declenche l'envoi de l'email
 * cote serveur) puis retente automatiquement le meme appel, qui reussit
 * desormais.
 */
export function useDownloadWithAuth<Args extends unknown[]>(
  downloadFn: (...args: Args) => Promise<Blob>,
  getOperationId: (...args: Args) => string,
  options: Options<Args>
) {
  const [downloading, setDownloading] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [pendingArgs, setPendingArgs] = useState<Args | null>(null)

  const attemptDownload = useCallback(
    async (...args: Args) => {
      setDownloading(true)
      try {
        const blob = await downloadFn(...args)
        const filename =
          typeof options.filename === 'function'
            ? options.filename(...args)
            : options.filename
        const downloadType =
          typeof options.downloadType === 'function'
            ? options.downloadType(...args)
            : options.downloadType
        await triggerBlobDownload(
          blob, filename, options.moduleKey, downloadType
        )
        options.onSuccess()
      } catch (e) {
        const status = (e as AxiosError)?.response?.status
        if (status === 401) {
          setPendingArgs(args)
          setShowAuthModal(true)
          return
        }
        const message =
          e instanceof Error ? e.message : 'Le telechargement a echoue.'
        options.onError(message)
      } finally {
        setDownloading(false)
      }
    },
    // `options` regroupe des callbacks (onSuccess/onError) definis
    // inline par la page appelante : les omettre des dependances
    // figerait ce hook sur les closures (toast, reset, etc.) de son tout
    // premier rendu plutot que de suivre l'etat courant du composant.
    [downloadFn, options]
  )

  const closeAuthModal = useCallback(() => {
    setShowAuthModal(false)
    setPendingArgs(null)
  }, [])

  // Expose au composant appelant (pour construire le callbackURL de
  // Google OAuth dans AuthModal - flux par redirection complete, qui ne
  // peut pas compter sur l'etat React en memoire pour retrouver quelle
  // operation reclamer au retour, cf. frontend/src/app/auth/resume).
  const pendingOperationId = pendingArgs ? getOperationId(...pendingArgs) : null

  const handleAuthenticated = useCallback(async () => {
    setShowAuthModal(false)
    const args = pendingArgs
    setPendingArgs(null)
    if (!args) return

    try {
      await client.post(`/core/operations/${getOperationId(...args)}/claim`)
    } catch {
      // Le rattachement peut echouer (ex. operation deja liee a un
      // autre compte) : on tente quand meme le telechargement
      // ci-dessous, qui echouera alors avec une erreur explicite
      // plutot que de bloquer silencieusement ici.
    }

    await attemptDownload(...args)
  }, [pendingArgs, attemptDownload, getOperationId])

  return {
    downloading,
    handleDownload: attemptDownload,
    showAuthModal,
    closeAuthModal,
    handleAuthenticated,
    pendingOperationId,
    moduleKey: options.moduleKey,
  }
}
