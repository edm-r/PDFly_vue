'use client'

import { useState, useCallback, useEffect, useMemo } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { RotateCw } from 'lucide-react'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import PDFViewer from '../../components/PDFViewer'
import PageThumbnailGrid from '../../components/PageThumbnailGrid'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import StepToolbar from '../../components/StepToolbar'
import ResultBanner from '../../components/ResultBanner'
import SectionLabel from '../../components/SectionLabel'
import AuthModal from '../../components/AuthModal'
import { rotateApi } from '../../api/rotate'
import { useDownloadWithAuth } from '../../hooks/useDownloadWithAuth'
import { useToastStore } from '../../store/toastStore'
import type { Operation, RotationMode } from '../../types'

type Step = 'upload' | 'configure' | 'processing' | 'result'

const ANGLES = [90, 180, 270]

export default function Rotate() {
  const toast = useToastStore()
  const [operationId, setOperationId] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('upload')

  const [files, setFiles] = useState<
    { id: string; original_filename: string; order_index: number }[]
  >([])
  const [mode, setMode] = useState<RotationMode>('whole_document')
  const [globalRotation, setGlobalRotation] = useState(90)
  const [pageRotations, setPageRotations] = useState<Record<number, number>>(
    {}
  )
  const [pageCounts, setPageCounts] = useState<Record<string, number>>({})

  const { data: operation } = useQuery<Operation>({
    queryKey: ['rotate', operationId],
    queryFn: () => rotateApi.get(operationId!),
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
    mutationFn: (uploaded: File[]) => rotateApi.create(uploaded),
    onSuccess: (op) => {
      setOperationId(op.id)
      setFiles(
        op.input_files
          .map((f) => ({
            id: f.id,
            original_filename: f.original_filename,
            order_index: f.order_index,
          }))
          .sort((a, b) => a.order_index - b.order_index)
      )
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
    mutationFn: () => {
      const config =
        mode === 'whole_document'
          ? { rotation_mode: mode, global_rotation: globalRotation }
          : { rotation_mode: mode, page_rotations: stringifyKeys(pageRotations) }
      return rotateApi
        .saveConfig(operationId!, config)
        .then(() => rotateApi.start(operationId!))
    },
    onSuccess: () => setStep('processing'),
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add('error', e.response?.data?.error ?? 'Erreur au lancement.')
    },
  })

  const reset = useCallback(() => {
    setStep('upload')
    setOperationId(null)
    setFiles([])
    setMode('whole_document')
    setGlobalRotation(90)
    setPageRotations({})
    setPageCounts({})
  }, [])

  const {
    downloading,
    handleDownload: downloadOperation,
    showAuthModal,
    closeAuthModal,
    handleAuthenticated,
    pendingOperationId,
    moduleKey,
  } = useDownloadWithAuth(rotateApi.download, (id) => id, {
    moduleKey: 'rotate',
    filename: 'rotated.pdf',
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

  // Decalage de numerotation globale par fichier, requis pour que les
  // rotations par page correspondent a l'ordre de concatenation cote
  // backend (fichiers dans l'ordre order_index, pages dans l'ordre naturel).
  const fileOffsets = useMemo(() => {
    const offsets: Record<string, number> = {}
    let cumulative = 0
    for (const f of files) {
      offsets[f.id] = cumulative
      cumulative += pageCounts[f.id] ?? 0
    }
    return offsets
  }, [files, pageCounts])

  const allCountsLoaded = files.length > 0 && files.every(
    (f) => pageCounts[f.id] != null
  )

  const handlePageClick = useCallback(
    (fileId: string) => (localPageNumber: number) => {
      if (mode !== 'per_page' || !allCountsLoaded) return
      const globalPage = (fileOffsets[fileId] ?? 0) + localPageNumber
      setPageRotations((prev) => {
        const current = prev[globalPage] ?? 0
        const next = (current + 90) % 360
        return { ...prev, [globalPage]: next }
      })
    },
    [mode, allCountsLoaded, fileOffsets]
  )

  const rotationOf = useCallback(
    (fileId: string) => (localPageNumber: number) => {
      if (mode === 'whole_document') return globalRotation
      const globalPage = (fileOffsets[fileId] ?? 0) + localPageNumber
      return pageRotations[globalPage] ?? 0
    },
    [mode, globalRotation, fileOffsets, pageRotations]
  )

  const canStart =
    mode === 'whole_document'
      ? ANGLES.includes(globalRotation)
      : Object.keys(pageRotations).length > 0

  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <PageHeader
        icon={RotateCw}
        title="Rotation PDF"
        description="Faites pivoter tout ou partie des pages de vos documents."
      />

      {step === 'upload' && (
        <DropZone
          onFiles={(uploaded) => uploadMutation.mutate(uploaded)}
          disabled={uploadMutation.isPending}
          label="Deposez vos fichiers PDF ici"
          sublabel="ou cliquez pour selectionner"
        />
      )}

      {step === 'configure' && operationId && files.length > 0 && (
        <Card className="space-y-6">
          <StepToolbar
            info={`${files.length} fichier${files.length > 1 ? 's' : ''}`}
            onReset={reset}
          />

          <div>
            <SectionLabel>Mode de rotation</SectionLabel>
            <div className="flex gap-2">
              {(['whole_document', 'per_page'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={[
                    'flex-1 py-2 rounded-lg border text-sm font-medium transition-colors',
                    mode === m
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300',
                  ].join(' ')}
                >
                  {m === 'whole_document' ? 'Document entier' : 'Page par page'}
                </button>
              ))}
            </div>
          </div>

          {mode === 'whole_document' ? (
            <div>
              <SectionLabel>Angle de rotation</SectionLabel>
              <div className="flex items-center gap-2">
                {ANGLES.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setGlobalRotation(a)}
                    className={[
                      'px-4 py-2 rounded-lg border text-sm font-medium transition-colors',
                      globalRotation === a
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300',
                    ].join(' ')}
                  >
                    {a} deg
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <SectionLabel>Rotation par page</SectionLabel>
              <p className="text-xs text-slate-500">
                {allCountsLoaded
                  ? 'Cliquez sur une page pour la faire pivoter de 90 degres a chaque clic.'
                  : 'Chargement des apercus des documents...'}
              </p>
            </div>
          )}

          <div>
            <SectionLabel>Apercu des documents</SectionLabel>
            <div className="space-y-4">
              {files.map((f) => (
                <div key={f.id}>
                  <p className="text-xs font-medium text-slate-500 mb-2 truncate">
                    {f.original_filename}
                  </p>
                  <div className="max-h-90 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <PageThumbnailGrid
                      url={rotateApi.originalFileUrl(operationId, f.id)}
                      onPagesLoaded={(n) =>
                        setPageCounts((prev) => ({ ...prev, [f.id]: n }))
                      }
                      rotationOf={rotationOf(f.id)}
                      onPageClick={(p) => handlePageClick(f.id)(p)}
                      renderOverlay={(p) => {
                        if (mode !== 'per_page') return null
                        const globalPage = (fileOffsets[f.id] ?? 0) + p
                        const angle = pageRotations[globalPage] ?? 0
                        if (!angle) return null
                        return (
                          <span className="text-[10px] font-medium text-blue-600">
                            {angle} deg
                          </span>
                        )
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => startMutation.mutate()}
            disabled={!canStart || startMutation.isPending}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
          >
            {startMutation.isPending ? 'Lancement...' : 'Faire pivoter'}
          </button>
        </Card>
      )}

      {step === 'processing' && <ProgressBar label="Rotation en cours..." />}

      {step === 'result' && operationId && (
        <div className="space-y-6">
          <ResultBanner
            message="Rotation terminee"
            onReset={reset}
            resetLabel="Nouvelle rotation"
          />

          <PDFViewer
            url={rotateApi.viewUrl(operationId)}
            onDownload={handleDownload}
            downloading={downloading}
          />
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

function stringifyKeys(record: Record<number, number>) {
  return Object.fromEntries(
    Object.entries(record).map(([k, v]) => [String(k), v])
  )
}
