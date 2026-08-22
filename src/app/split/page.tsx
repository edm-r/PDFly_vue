'use client'

import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Scissors, Plus, Trash2, FileText } from 'lucide-react'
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
import { splitApi } from '../../api/split'
import { useDownloadWithAuth } from '../../hooks/useDownloadWithAuth'
import { useToastStore } from '../../store/toastStore'
import type { Operation, SplitMode, PageRange } from '../../types'

type Step = 'upload' | 'configure' | 'processing' | 'result'

const MODES: { value: SplitMode; label: string }[] = [
  { value: 'ranges', label: 'Plages de pages' },
  { value: 'every_n_pages', label: 'Toutes les N pages' },
  { value: 'page_selection', label: 'Selection de pages' },
]

export default function Split() {
  const toast = useToastStore()
  const [operationId, setOperationId] = useState<string | null>(null)
  const [fileId, setFileId] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('upload')
  const [selectedOutputId, setSelectedOutputId] = useState<string | null>(
    null
  )

  const [mode, setMode] = useState<SplitMode>('ranges')
  const [numPages, setNumPages] = useState(0)
  const [ranges, setRanges] = useState<PageRange[]>([{ start: 1, end: 1 }])
  const [everyN, setEveryN] = useState(1)
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set())
  const [lastClicked, setLastClicked] = useState<number | null>(null)

  const { data: operation } = useQuery<Operation>({
    queryKey: ['split', operationId],
    queryFn: () => splitApi.get(operationId!),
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
      setSelectedOutputId(operation.output_files?.[0]?.id ?? null)
    }
    if (operation.status === 'failed') {
      toast.add('error', operation.error_message ?? 'Le traitement a echoue.')
      setStep('configure')
    }
  }, [operation?.status]) // eslint-disable-line

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => splitApi.create(files[0]),
    onSuccess: (op) => {
      setOperationId(op.id)
      setFileId(op.input_files[0]?.id ?? null)
      setStep('configure')
    },
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add(
        'error',
        e.response?.data?.error ?? "Erreur lors de l'import."
      )
    },
  })

  const handleFiles = useCallback(
    (files: File[]) => {
      // DropZone ignore la restriction "multiple" lors d'un glisser-deposer
      // (elle ne s'applique qu'au selecteur de fichiers natif) : sans cette
      // verification explicite, deposer 2 fichiers enverrait silencieusement
      // le premier au serveur et ignorerait le second, sans aucun retour a
      // l'utilisateur.
      if (files.length > 1) {
        toast.add(
          'error',
          'Le decoupage ne traite qu\'un seul fichier a la fois.'
        )
        return
      }
      uploadMutation.mutate(files)
    },
    [uploadMutation, toast]
  )

  const startMutation = useMutation({
    mutationFn: () => {
      const config =
        mode === 'ranges'
          ? { split_mode: mode, page_ranges: ranges }
          : mode === 'every_n_pages'
          ? { split_mode: mode, pages_per_split: everyN }
          : {
              split_mode: mode,
              selected_pages: Array.from(selectedPages).sort((a, b) => a - b),
            }
      return splitApi
        .saveConfig(operationId!, config)
        .then(() => splitApi.start(operationId!))
    },
    onSuccess: () => setStep('processing'),
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add('error', e.response?.data?.error ?? 'Erreur au lancement.')
    },
  })

  const reset = useCallback(() => {
    setStep('upload')
    setOperationId(null)
    setFileId(null)
    setMode('ranges')
    setNumPages(0)
    setRanges([{ start: 1, end: 1 }])
    setEveryN(1)
    setSelectedPages(new Set())
    setLastClicked(null)
    setSelectedOutputId(null)
  }, [])

  const handlePageClick = useCallback(
    (pageNumber: number, e: React.MouseEvent) => {
      if (mode !== 'page_selection') return
      setSelectedPages((prev) => {
        const next = new Set(prev)
        if (e.shiftKey && lastClicked != null) {
          const [lo, hi] =
            lastClicked < pageNumber
              ? [lastClicked, pageNumber]
              : [pageNumber, lastClicked]
          for (let p = lo; p <= hi; p++) next.add(p)
        } else if (next.has(pageNumber)) {
          next.delete(pageNumber)
        } else {
          next.add(pageNumber)
        }
        return next
      })
      setLastClicked(pageNumber)
    },
    [mode, lastClicked]
  )

  const isSelected = useCallback(
    (pageNumber: number) => {
      if (mode === 'page_selection') return selectedPages.has(pageNumber)
      if (mode === 'ranges') {
        return ranges.some(
          (r) => pageNumber >= r.start && pageNumber <= r.end
        )
      }
      return false
    },
    [mode, selectedPages, ranges]
  )

  const updateRange = (idx: number, field: 'start' | 'end', value: number) => {
    setRanges((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r))
    )
  }

  const canStart =
    mode === 'ranges'
      ? ranges.length > 0 &&
        ranges.every((r) => r.start >= 1 && r.end >= r.start)
      : mode === 'every_n_pages'
      ? everyN >= 1
      : selectedPages.size > 0

  const [downloadingOutputId, setDownloadingOutputId] = useState<
    string | null
  >(null)

  const {
    handleDownload: downloadOutputRaw,
    showAuthModal: showOutputAuthModal,
    closeAuthModal: closeOutputAuthModal,
    handleAuthenticated: handleOutputAuthenticated,
    pendingOperationId: outputPendingOperationId,
    moduleKey: outputModuleKey,
  } = useDownloadWithAuth(splitApi.downloadOutput, (id) => id, {
    moduleKey: 'split',
    filename: (_id, outputId) =>
      operation?.output_files?.find((o) => o.id === outputId)?.filename ??
      'fichier.pdf',
    onSuccess: () => {},
    onError: (msg) => toast.add('error', msg),
  })

  const handleDownloadOutput = useCallback(
    async (outputId: string) => {
      if (!operationId) return
      setDownloadingOutputId(outputId)
      try {
        await downloadOutputRaw(operationId, outputId)
      } finally {
        setDownloadingOutputId(null)
      }
    },
    [operationId, downloadOutputRaw]
  )

  const {
    downloading,
    handleDownload: downloadAllOperation,
    showAuthModal,
    closeAuthModal,
    handleAuthenticated,
    pendingOperationId,
    moduleKey,
  } = useDownloadWithAuth(splitApi.download, (id) => id, {
    moduleKey: 'split',
    filename: 'split.zip',
    downloadType: 'archive',
    onSuccess: () => {
      toast.add('success', 'Archive telechargee avec succes.')
      reset()
    },
    onError: (msg) => toast.add('error', msg),
  })

  const handleDownloadAll = useCallback(() => {
    if (!operationId) return
    downloadAllOperation(operationId)
  }, [operationId, downloadAllOperation])

  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <PageHeader
        icon={Scissors}
        title="Decoupage PDF"
        description="Decoupez un document PDF en plusieurs fichiers selon le mode choisi."
      />

      {step === 'upload' && (
        <DropZone
          onFiles={handleFiles}
          multiple={false}
          disabled={uploadMutation.isPending}
          label="Deposez votre fichier PDF ici"
          sublabel="ou cliquez pour selectionner un fichier unique"
        />
      )}

      {step === 'configure' && operationId && fileId && (
        <Card className="space-y-6">
          <StepToolbar
            info={numPages > 0 ? `${numPages} pages` : 'Chargement du document...'}
            onReset={reset}
          />

          <div>
            <SectionLabel>Mode de decoupage</SectionLabel>
            <div className="flex gap-2">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setMode(m.value)}
                  className={[
                    'flex-1 py-2 rounded-lg border text-sm font-medium transition-colors',
                    mode === m.value
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300',
                  ].join(' ')}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'ranges' && (
            <div>
              <SectionLabel>Plages de pages</SectionLabel>
              <div className="space-y-2">
                {ranges.map((r, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={numPages || undefined}
                      value={r.start}
                      onChange={(e) =>
                        updateRange(idx, 'start', Number(e.target.value))
                      }
                      className="w-20 px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-sm text-slate-400">a</span>
                    <input
                      type="number"
                      min={r.start}
                      max={numPages || undefined}
                      value={r.end}
                      onChange={(e) =>
                        updateRange(idx, 'end', Number(e.target.value))
                      }
                      className="w-20 px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-xs text-slate-400 flex-1">
                      fichier {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setRanges((prev) => prev.filter((_, i) => i !== idx))
                      }
                      disabled={ranges.length <= 1}
                      className="p-1.5 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setRanges((prev) => [
                      ...prev,
                      { start: 1, end: numPages || 1 },
                    ])
                  }
                  className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <Plus size={12} />
                  Ajouter une plage
                </button>
              </div>
            </div>
          )}

          {mode === 'every_n_pages' && (
            <div>
              <SectionLabel>Pages par fichier</SectionLabel>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={numPages || undefined}
                  value={everyN}
                  onChange={(e) => setEveryN(Number(e.target.value))}
                  className="w-24 px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {numPages > 0 && everyN > 0 && (
                  <span className="text-xs text-slate-400">
                    Produira {Math.ceil(numPages / everyN)} fichier(s)
                  </span>
                )}
              </div>
            </div>
          )}

          {mode === 'page_selection' && (
            <div>
              <SectionLabel>Selection de pages</SectionLabel>
              <p className="text-xs text-slate-500">
                Cliquez sur les pages a extraire. Maintenez majuscule pour
                selectionner une plage. {selectedPages.size} page(s)
                selectionnee(s).
              </p>
            </div>
          )}

          <div>
            <SectionLabel>Apercu des pages</SectionLabel>
            <div className="max-h-105 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4">
              <PageThumbnailGrid
                url={splitApi.originalFileUrl(operationId, fileId)}
                onPagesLoaded={(n) => {
                  setNumPages(n)
                  setRanges((prev) =>
                    prev.map((r) => ({ ...r, end: Math.min(r.end, n) || n }))
                  )
                }}
                isSelected={isSelected}
                onPageClick={handlePageClick}
              />
            </div>
          </div>

          <button
            onClick={() => startMutation.mutate()}
            disabled={!canStart || startMutation.isPending}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
          >
            {startMutation.isPending ? 'Lancement...' : 'Decouper'}
          </button>
        </Card>
      )}

      {step === 'processing' && <ProgressBar label="Decoupage en cours..." />}

      {step === 'result' && operationId && operation?.output_files && (
        <div className="space-y-6">
          <ResultBanner
            message={`Decoupage termine, ${operation.output_files.length} fichier(s) produit(s)`}
            onReset={reset}
            resetLabel="Nouveau decoupage"
          />

          <Card className="space-y-2">
            <SectionLabel>Fichiers produits</SectionLabel>
            {operation.output_files.map((out) => (
              <div
                key={out.id}
                className={[
                  'flex items-center gap-3 rounded-lg border px-3 py-2.5',
                  selectedOutputId === out.id
                    ? 'border-blue-400 bg-blue-50'
                    : 'border-slate-200 bg-white',
                ].join(' ')}
              >
                <button
                  onClick={() => setSelectedOutputId(out.id)}
                  className="flex items-center gap-3 flex-1 text-left min-w-0"
                >
                  <FileText size={16} className="text-slate-400 shrink-0" />
                  <span className="text-sm font-medium text-slate-800 truncate">
                    {out.filename}
                  </span>
                  {out.page_count != null && (
                    <span className="text-xs text-slate-400 shrink-0">
                      {out.page_count} page{out.page_count > 1 ? 's' : ''}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => handleDownloadOutput(out.id)}
                  disabled={downloadingOutputId === out.id}
                  className="shrink-0 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
                >
                  {downloadingOutputId === out.id
                    ? 'Telechargement...'
                    : 'Telecharger'}
                </button>
              </div>
            ))}
          </Card>

          {selectedOutputId && (
            <PDFViewer
              url={splitApi.outputViewUrl(operationId, selectedOutputId)}
              onDownload={() => handleDownloadOutput(selectedOutputId)}
              downloading={downloadingOutputId === selectedOutputId}
            />
          )}

          <button
            onClick={handleDownloadAll}
            disabled={downloading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
          >
            {downloading ? 'Telechargement...' : "Telecharger tout (ZIP)"}
          </button>
        </div>
      )}

      {showOutputAuthModal && (
        <AuthModal
          onClose={closeOutputAuthModal}
          onAuthenticated={handleOutputAuthenticated}
          moduleKey={outputModuleKey}
          operationId={outputPendingOperationId}
        />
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
