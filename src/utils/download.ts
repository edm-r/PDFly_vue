import posthog from '../lib/posthog'

/**
 * Declenche le telechargement d'un blob de maniere fiable.
 * L'ancre doit etre attachee au DOM avant le clic sur certains navigateurs,
 * et l'URL ne doit etre revoquee qu'apres que le navigateur ait lu le blob.
 *
 * `module` (spec 2.13, evenement pdf_downloaded) : centralise ici plutot
 * que disperse dans chacun des 8 appels de module, puisque les 8 pages
 * appellent deja toutes cette meme fonction pour leur telechargement.
 * L'evenement n'est emis qu'apres le declenchement effectif du
 * telechargement (jamais si le blob contient une erreur JSON, voir plus
 * bas), pour ne jamais compter un telechargement qui a echoue.
 */
export async function triggerBlobDownload(
  blob: Blob,
  filename: string,
  module: string,
  downloadType: 'single' | 'archive' = 'single'
) {
  // Le serveur peut renvoyer une erreur JSON avec un responseType blob
  if (blob.type && blob.type.includes('application/json')) {
    const text = await blob.text()
    try {
      const parsed = JSON.parse(text) as { error?: string }
      throw new Error(parsed.error ?? 'Le telechargement a echoue.')
    } catch (e) {
      if (e instanceof Error) throw e
      throw new Error('Le telechargement a echoue.')
    }
  }

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 10000)

  posthog.capture('pdf_downloaded', { module, download_type: downloadType })
}
