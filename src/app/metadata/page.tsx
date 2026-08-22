'use client'

import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Tags, Eraser, FileArchive } from 'lucide-react'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import PDFViewer from '../../components/PDFViewer'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import StepToolbar from '../../components/StepToolbar'
import ResultBanner from '../../components/ResultBanner'
import SectionLabel from '../../components/SectionLabel'
import AuthModal from '../../components/AuthModal'
import { metadataApi } from '../../api/metadata'
import { useDownloadWithAuth } from '../../hooks/useDownloadWithAuth'
import { useToastStore } from '../../store/toastStore'
import type { Operation, OriginalMetadata } from '../../types'

type Step = 'upload' | 'configure' | 'processing' | 'result'

const FIELD_LABELS: Record<string, string> = {
  creator: 'Logiciel createur',
  producer: 'Producteur',
  creation_date: 'Date de creation',
  modification_date: 'Derniere modification',
}

export default function Metadata() {
  const toast = useToastStore()

  const [operationId, setOperationId] = useState<string | null>(null)
  const [fileCount, setFileCount] = useState(0)
  const [step, setStep] = useState<Step>('upload')

  const [clearAll, setClearAll] = useState(false)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [subject, setSubject] = useState('')
  const [keywords, setKeywords] = useState('')
  // Capture locale de l'instantane des metadonnees d'origine au moment de
  // l'upload : la requete `operation` ci-dessous n'est activee qu'aux
  // etapes processing/result, jamais pendant configure, donc le panneau
  // "Informations d'origine" (rendu uniquement pendant configure) ne
  // pourrait sinon jamais s'afficher.
  const [originalMetadata, setOriginalMetadata] = useState<OriginalMetadata | null>(null)

  const { data: operation } = useQuery<Operation>({
    queryKey: ['metadata', operationId],
    queryFn: () => metadataApi.get(operationId!),
    enabled: !!operationId && (step === 'processing' || step === 'result'),
    refetchInterval: (query) => {
      const s = query.state.data?.status
      return s === 'success' || s === 'failed' ? false : 2000
    },
  })

  useEffect(() => {
    if (!operation) return
    if (operation.status === 'success' && step === 'processing') {
      setStep('result')
    }
    if (operation.status === 'failed') {
      toast.add('error', operation.error_message ?? 'Le traitement a echoue.')
      setStep('configure')
    }
  }, [operation?.status]) // eslint-disable-line

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => metadataApi.create(files),
    onSuccess: (op) => {
      setOperationId(op.id)
      setFileCount(op.input_files.length)
      const original = op.metadata_config?.original_metadata
      setOriginalMetadata(original ?? null)
      setTitle(original?.title ?? '')
      setAuthor(original?.author ?? '')
      setSubject(original?.subject ?? '')
      setKeywords(original?.keywords ?? '')
      setStep('configure')
    },
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add(
        'error',
        e.response?.data?.error ?? "Erreur lors de l'import."
      )
    },
  })

  const startMutation = useMutation({
    mutationFn: () =>
      metadataApi
        .saveConfig(operationId!, {
          clear_all: clearAll,
          new_title: title,
          new_author: author,
          new_subject: subject,
          new_keywords: keywords,
        })
        .then(() => metadataApi.start(operationId!)),
    onSuccess: () => setStep('processing'),
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add('error', e.response?.data?.error ?? 'Erreur au lancement.')
    },
  })

  const reset = useCallback(() => {
    setOperationId(null)
    setFileCount(0)
    setStep('upload')
    setClearAll(false)
    setTitle('')
    setAuthor('')
    setSubject('')
    setKeywords('')
    setOriginalMetadata(null)
  }, [])

  const {
    downloading,
    handleDownload: downloadOperation,
    showAuthModal,
    closeAuthModal,
    handleAuthenticated,
    pendingOperationId,
    moduleKey,
  } = useDownloadWithAuth(metadataApi.download, (id) => id, {
    moduleKey: 'metadata',
    filename: () => (fileCount > 1 ? 'cleaned.zip' : 'cleaned.pdf'),
    downloadType: () => (fileCount > 1 ? 'archive' : 'single'),
    onSuccess: () => {
      toast.add('success', 'Fichier telecharge avec succes.')
      reset()
    },
    onError: (msg) => toast.add('error', msg),
  })

  const handleDownload = useCallback(() => {
    if (!operationId) return
    downloadOperation(operationId)
  }, [operationId, downloadOperation])

  const original = originalMetadata
  const inputClass =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white disabled:opacity-50 disabled:bg-slate-50'

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <PageHeader
        icon={Tags}
        title="Metadonnees PDF"
        description="Consultez, modifiez ou supprimez les metadonnees d'un document."
      />

      {step === 'upload' && (
        <DropZone
          onFiles={(files) => uploadMutation.mutate(files)}
          disabled={uploadMutation.isPending}
          label="Deposez vos fichiers PDF ici"
          sublabel="ou cliquez pour selectionner"
        />
      )}

      {step === 'configure' && (
        <Card className="space-y-6">
          <StepToolbar
            info={`${fileCount} fichier${fileCount > 1 ? 's' : ''} a traiter`}
            onReset={reset}
          />

          {original && (original.creator || original.producer) && (
            <div>
              <SectionLabel>Informations d'origine</SectionLabel>
              <div className="grid grid-cols-2 gap-3 text-xs text-slate-500">
                {(['creator', 'producer', 'creation_date', 'modification_date'] as const).map(
                  (key) =>
                    original[key] ? (
                      <div key={key}>
                        <p className="text-slate-400">{FIELD_LABELS[key]}</p>
                        <p className="text-slate-700 truncate">{original[key]}</p>
                      </div>
                    ) : null
                )}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-3">
              <SectionLabel>Champs modifiables</SectionLabel>
            </div>
            <button
              type="button"
              onClick={() => setClearAll((v) => !v)}
              className={[
                'w-full flex items-center gap-3 text-left px-4 py-3 rounded-xl border transition-colors mb-4',
                clearAll
                  ? 'border-red-400 bg-red-50'
                  : 'border-slate-200 bg-white hover:border-slate-300',
              ].join(' ')}
            >
              <Eraser
                size={16}
                className={clearAll ? 'text-red-600' : 'text-slate-400'}
              />
              <span>
                <span className="block text-sm font-medium text-slate-800">
                  Supprimer toutes les metadonnees
                </span>
                <span className="block text-xs text-slate-500 mt-0.5">
                  Efface le titre, l'auteur, le sujet, les mots-cles et le
                  logiciel createur en une seule action.
                </span>
              </span>
            </button>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Titre
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={clearAll}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Auteur
                </label>
                <input
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  disabled={clearAll}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Sujet
                </label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  disabled={clearAll}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Mots-cles
                </label>
                <input
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  disabled={clearAll}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <button
            onClick={() => startMutation.mutate()}
            disabled={startMutation.isPending}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
          >
            {startMutation.isPending ? 'Lancement...' : 'Appliquer'}
          </button>
        </Card>
      )}

      {step === 'processing' && <ProgressBar label="Traitement en cours..." />}

      {step === 'result' && operationId && (
        <div className="space-y-6">
          <ResultBanner
            message="Metadonnees mises a jour"
            onReset={reset}
            resetLabel="Nouvelle operation"
          />

          {fileCount === 1 ? (
            <PDFViewer
              url={metadataApi.viewUrl(operationId)}
              onDownload={handleDownload}
              downloading={downloading}
            />
          ) : (
            <Card className="flex flex-col items-center gap-4 py-10">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                <FileArchive size={22} className="text-slate-400" />
              </div>
              <p className="text-sm text-slate-500 text-center px-6">
                Plusieurs fichiers ont ete traites. Telechargez-les regroupes
                dans une archive ZIP.
              </p>
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors"
              >
                {downloading ? 'Telechargement...' : "Telecharger l'archive ZIP"}
              </button>
            </Card>
          )}
        </div>
      )}

      {showAuthModal && (
        <AuthModal
          onClose={closeAuthModal}
          onAuthenticated={handleAuthenticated}
          moduleKey={moduleKey}
          operationId={pendingOperationId}
        />
      )}
    </main>
  )
}
