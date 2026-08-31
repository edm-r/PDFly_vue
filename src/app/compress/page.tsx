'use client'

import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import Link from 'next/link'
import { Gauge, FileArchive, ScanText, Lock } from 'lucide-react'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import PDFViewer from '../../components/PDFViewer'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import StepToolbar from '../../components/StepToolbar'
import ResultBanner from '../../components/ResultBanner'
import SectionLabel from '../../components/SectionLabel'
import AuthModal from '../../components/AuthModal'
import { compressApi } from '../../api/compress'
import { accountApi } from '../../api/account'
import { useDownloadWithAuth } from '../../hooks/useDownloadWithAuth'
import { useToastStore } from '../../store/toastStore'
import type { Operation, CompressionLevel } from '../../types'

type Step = 'upload' | 'configure' | 'processing' | 'result'

const LEVELS: {
  value: CompressionLevel
  label: string
  description: string
  proOnly: boolean
}[] = [
  {
    value: 'low',
    label: 'Faible',
    description: "Qualite d'image preservee, gain modere",
    proOnly: false,
  },
  {
    value: 'balanced',
    label: 'Equilibre',
    description: 'Compromis recommande entre qualite et taille',
    proOnly: false,
  },
  {
    value: 'maximum',
    label: 'Maximal',
    description: "Reduction la plus agressive, qualite d'image reduite",
    proOnly: true,
  },
  {
    value: 'lossless',
    label: 'Sans perte',
    description: 'Optimisation de structure uniquement, aucune perte',
    proOnly: true,
  },
]

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`
}

export default function Compress() {
  const toast = useToastStore()
  const [operationId, setOperationId] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('upload')
  const [level, setLevel] = useState<CompressionLevel>('balanced')
  const [fileCount, setFileCount] = useState(0)

  const { data: usage } = useQuery({
    queryKey: ['account', 'usage'],
    queryFn: () => accountApi.usage(),
  })
  const isPro = usage?.plan === 'pro'

  const { data: operation } = useQuery<Operation>({
    queryKey: ['compress', operationId],
    queryFn: () => compressApi.get(operationId!),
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
    mutationFn: (files: File[]) => compressApi.create(files),
    onSuccess: (op) => {
      setOperationId(op.id)
      setFileCount(op.input_files.length)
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
      compressApi
        .saveConfig(operationId!, level)
        .then(() => compressApi.start(operationId!)),
    onSuccess: () => setStep('processing'),
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add('error', e.response?.data?.error ?? 'Erreur au lancement.')
    },
  })

  const reset = useCallback(() => {
    setStep('upload')
    setOperationId(null)
    setFileCount(0)
    setLevel('balanced')
  }, [])

  const {
    downloading,
    handleDownload: downloadOperation,
    showAuthModal,
    closeAuthModal,
    handleAuthenticated,
    pendingOperationId,
    moduleKey,
  } = useDownloadWithAuth(compressApi.download, (id) => id, {
    moduleKey: 'compress',
    filename: () => (fileCount > 1 ? 'compressed.zip' : 'compressed.pdf'),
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

  const config = operation?.compression_config
  const reduction =
    config?.compressed_size_bytes != null && config.original_size_bytes > 0
      ? Math.round(
          (1 - config.compressed_size_bytes / config.original_size_bytes) *
            100
        )
      : null

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <PageHeader
        icon={Gauge}
        title="Compression PDF"
        description="Reduisez la taille de vos fichiers PDF selon le niveau choisi."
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
            info={`${fileCount} fichier${fileCount > 1 ? 's' : ''} a compresser`}
            onReset={reset}
          />

          <div>
            <SectionLabel>Niveau de compression</SectionLabel>
            <div className="space-y-2">
              {LEVELS.map((l) => {
                const locked = l.proOnly && !isPro
                return (
                  <button
                    key={l.value}
                    type="button"
                    onClick={() => !locked && setLevel(l.value)}
                    disabled={locked}
                    className={[
                      'w-full flex items-start gap-3 text-left px-4 py-3 rounded-xl border transition-colors',
                      locked
                        ? 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-70'
                        : level === l.value
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 bg-white hover:border-slate-300',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0',
                        !locked && level === l.value
                          ? 'border-blue-500'
                          : 'border-slate-300',
                      ].join(' ')}
                    >
                      {!locked && level === l.value && (
                        <span className="w-2 h-2 rounded-full bg-blue-500" />
                      )}
                    </span>
                    <span className="flex-1">
                      <span className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-slate-800">
                          {l.label}
                        </p>
                        {l.proOnly && (
                          <Lock size={12} className="text-slate-400" />
                        )}
                      </span>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {l.description}
                      </p>
                      {locked && (
                        <p className="text-xs text-blue-600 mt-1">
                          Reserve au palier Pro
                        </p>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
            {!isPro && (
              <p className="text-xs text-slate-400 mt-3">
                <Link href="/account" className="text-blue-600 hover:text-blue-700">
                  Voir mon palier
                </Link>{' '}
                pour debloquer les niveaux Maximal et Sans perte.
              </p>
            )}
          </div>

          <button
            onClick={() => startMutation.mutate()}
            disabled={startMutation.isPending}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
          >
            {startMutation.isPending ? 'Lancement...' : 'Compresser'}
          </button>
        </Card>
      )}

      {step === 'processing' && (
        <ProgressBar label="Compression en cours..." />
      )}

      {step === 'result' && operationId && (
        <div className="space-y-6">
          <ResultBanner
            message="Compression terminee"
            onReset={reset}
            resetLabel="Nouvelle compression"
          />

          {config && (
            <Card className="flex items-center gap-4 py-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                <Gauge size={18} className="text-blue-600" />
              </div>
              <div className="flex-1 grid grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-slate-400 text-xs">Taille originale</p>
                  <p className="font-medium text-slate-800">
                    {formatSize(config.original_size_bytes)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Taille finale</p>
                  <p className="font-medium text-slate-800">
                    {config.compressed_size_bytes != null
                      ? formatSize(config.compressed_size_bytes)
                      : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Reduction</p>
                  <p className="font-medium text-green-600">
                    {reduction != null ? `${reduction}%` : '-'}
                  </p>
                </div>
              </div>
            </Card>
          )}

          {config?.used_jbig2_reencoding && (
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
              <ScanText size={14} className="shrink-0 text-slate-400" />
              Recompression optimisee appliquee aux pages scannees.
            </div>
          )}

          {fileCount === 1 ? (
            <PDFViewer
              url={compressApi.viewUrl(operationId)}
              onDownload={handleDownload}
              downloading={downloading}
            />
          ) : (
            <Card className="flex flex-col items-center gap-4 py-10">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                <FileArchive size={22} className="text-slate-400" />
              </div>
              <p className="text-sm text-slate-500 text-center px-6">
                Plusieurs fichiers ont ete compresses. Telechargez-les
                regroupes dans une archive ZIP.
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
