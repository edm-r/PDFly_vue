'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { CheckCircle2, Loader2, AlertCircle, Download } from 'lucide-react'
import Card from '../../../components/Card'
import PageHeader from '../../../components/PageHeader'
import client from '../../../api/client'

// Point de retour du flux Google OAuth ouvert depuis AuthModal (spec :
// "le popup doit prendre en charge la connexion via Google"). Une
// redirection complete de page perd tout l'etat React de la page module
// d'origine (fichiers importes, etape courante) : plutot que de tenter
// de le reconstruire, cette page dediee se contente de rattacher
// l'operation au compte desormais connecte (POST /api/core/operations/
// <id>/claim) puis propose un lien de telechargement direct - une simple
// navigation `<a href>` vers l'API suffit, le cookie de session envoye
// automatiquement rend la requete authentifiee sans code JS
// supplementaire.
//
// Ne couvre que le telechargement groupe (pas le telechargement par
// fichier individuel de decoupage/extraction) : l'identifiant du
// fichier precis n'est pas connu ici, seulement celui de l'operation.

type Status = 'claiming' | 'ready' | 'error'

function AuthResumeContent() {
  const searchParams = useSearchParams()
  const operationId = searchParams.get('operation')
  const moduleKey = searchParams.get('module')

  const [status, setStatus] = useState<Status>('claiming')
  const [errorMessage, setErrorMessage] = useState('')
  const downloadLinkRef = useRef<HTMLAnchorElement>(null)
  const autoClicked = useRef(false)

  useEffect(() => {
    if (!operationId || !moduleKey) {
      setStatus('error')
      setErrorMessage('Lien de connexion invalide.')
      return
    }

    client
      .post(`/core/operations/${operationId}/claim`)
      .then(() => setStatus('ready'))
      .catch((e) => {
        const msg =
          e?.response?.data?.error ??
          "Impossible de recuperer ce fichier. Le lien a peut-etre expire."
        setErrorMessage(msg)
        setStatus('error')
      })
  }, [operationId, moduleKey])

  useEffect(() => {
    // Declenchement automatique du telechargement des que le lien existe,
    // en plus du bouton (secours si le navigateur bloque le clic
    // programmatique).
    if (status === 'ready' && !autoClicked.current) {
      autoClicked.current = true
      downloadLinkRef.current?.click()
    }
  }, [status])

  const downloadUrl =
    operationId && moduleKey
      ? `/api/${moduleKey}/operations/${operationId}/download`
      : '#'

  return (
    <main className="max-w-md mx-auto px-4 py-16">
      <PageHeader
        icon={status === 'error' ? AlertCircle : CheckCircle2}
        title="Connexion reussie"
        description="Votre fichier PDFly."
      />

      <Card className="space-y-5 text-center">
        {status === 'claiming' && (
          <div className="flex flex-col items-center gap-3 py-6">
            <Loader2 size={24} className="animate-spin text-slate-400" />
            <p className="text-sm text-slate-500">
              Recuperation de votre fichier...
            </p>
          </div>
        )}

        {status === 'ready' && (
          <div className="flex flex-col items-center gap-4 py-4">
            <p className="text-sm text-slate-700">
              Votre fichier est pret. Le telechargement a du demarrer
              automatiquement.
            </p>
            <a
              ref={downloadLinkRef}
              href={downloadUrl}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Download size={16} />
              Telecharger
            </a>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center gap-3 py-6">
            <AlertCircle size={24} className="text-red-500" />
            <p className="text-sm text-slate-700">{errorMessage}</p>
          </div>
        )}
      </Card>
    </main>
  )
}

export default function AuthResume() {
  // useSearchParams() n'a de valeur qu'au rendu client (query string de
  // la requete du navigateur) : Next.js exige donc une limite Suspense
  // autour de tout composant qui l'utilise pour pouvoir prerendre le
  // reste de la page statiquement (`next build` echoue sinon avec
  // "useSearchParams() should be wrapped in a suspense boundary" -
  // constate en test reel, invisible en dev car `next dev` ne prerend
  // jamais). Le fallback ci-dessous est quasi instantane : il ne
  // s'affiche que le temps de l'hydratation initiale, jamais pendant
  // l'appel reseau de rattachement (gere par AuthResumeContent lui-meme
  // via son propre etat 'claiming').
  return (
    <Suspense fallback={null}>
      <AuthResumeContent />
    </Suspense>
  )
}
