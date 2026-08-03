/**
 * Declenche le telechargement d'un blob de maniere fiable.
 * L'ancre doit etre attachee au DOM avant le clic sur certains navigateurs,
 * et l'URL ne doit etre revoquee qu'apres que le navigateur ait lu le blob.
 */
export async function triggerBlobDownload(blob: Blob, filename: string) {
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
}
