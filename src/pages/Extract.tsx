import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { FileSearch, FileText, Images, Download } from 'lucide-react'
import DropZone from '../components/DropZone'
import ProgressBar from '../components/ProgressBar'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'
import StepToolbar from '../components/StepToolbar'
import ResultBanner from '../components/ResultBanner'
import SectionLabel from '../components/SectionLabel'
import { extractApi } from '../api/extract'
import { triggerBlobDownload } from '../utils/download'
import { useToastStore } from '../store/toastStore'
import type { Operation, ExtractMode, ExtractOutputFormat } from '../types'

type Step = 'upload' | 'configure' | 'processing' | 'result'

export default function Extract() {
  const toast = useToastStore()

  const [operationId, setOperationId] = useState<string | null>(null)
  const [fileCount, setFileCount] = useState(0)
  const [step, setStep] = useState<Step>('upload')
  const [downloading, setDownloading] = useState(false)

  const [mode, setMode] = useState<ExtractMode>('text')
  const [outputFormat, setOutputFormat] = useState<ExtractOutputFormat>('txt')
  const [limitPages, setLimitPages] = useState(false)
  const [rangeStart, setRangeStart] = useState(1)
  const [rangeEnd, setRangeEnd] = useState(1)

  const [textPreview, setTextPreview] = useState<string | null>(null)
  const [textLoading, setTextLoading] = useState(false)

  const { data: operation } = useQuery<Operation>({
    queryKey: ['extract', operationId],
    queryFn: () => extractApi.get(operationId!),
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

  useEffect(() => {
    if (
      step === 'result' &&
      operation?.status === 'success' &&
      operation.extract_config?.extract_mode === 'text' &&
      operation.extract_config?.output_format === 'txt' &&
      textPreview === null &&
      !textLoading &&
      operationId
    ) {
      setTextLoading(true)
      extractApi
        .getExtractedText(operationId)
        .then(setTextPreview)
        .catch(() => setTextPreview(''))
        .finally(() => setTextLoading(false))
    }
  }, [step, operation, textPreview, textLoading, operationId])

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => extractApi.create(files),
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
    mutationFn: () => {
      const page_range = limitPages
        ? [{ start: rangeStart, end: rangeEnd }]
        : []
      return extractApi
        .saveConfig(operationId!, {
          extract_mode: mode,
          output_format: mode === 'text' ? outputFormat : undefined,
          page_range,
        })
        .then(() => extractApi.start(operationId!))
    },
    onSuccess: () => setStep('processing'),
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add('error', e.response?.data?.error ?? 'Erreur au lancement.')
    },
  })

  const reset = useCallback(() => {
    setOperationId(null)
    setFileCount(0)
    setStep('upload')
    setMode('text')
    setOutputFormat('txt')
    setLimitPages(false)
    setRangeStart(1)
    setRangeEnd(1)
    setTextPreview(null)
    setTextLoading(false)
  }, [])

  const handleDownload = useCallback(async () => {
    if (!operationId) return
    setDownloading(true)
    try {
      const blob = await extractApi.download(operationId)
      const filename =
        mode === 'images'
          ? 'images.zip'
          : outputFormat === 'docx'
          ? 'extracted.docx'
          : 'extracted.txt'
      await triggerBlobDownload(blob, filename)
      toast.add('success', 'Fichier telecharge avec succes.')
      reset()
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : 'Erreur lors du telechargement.'
      toast.add('error', msg)
    } finally {
      setDownloading(false)
    }
  }, [operationId, mode, outputFormat, toast, reset])

  const handleDownloadImage = useCallback(
    async (outputId: string, filename: string) => {
      if (!operationId) return
      try {
        const blob = await extractApi.downloadOutput(operationId, outputId)
        await triggerBlobDownload(blob, filename)
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : 'Erreur lors du telechargement.'
        toast.add('error', msg)
      }
    },
    [operationId, toast]
  )

  const config = operation?.extract_config

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <PageHeader
        icon={FileSearch}
        title="Extraction de contenu PDF"
        description="Recuperez le texte ou les images contenus dans vos documents."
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

          <div>
            <SectionLabel>Mode d'extraction</SectionLabel>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('text')}
                className={[
                  'flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-sm font-medium transition-colors',
                  mode === 'text'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300',
                ].join(' ')}
              >
                <FileText size={14} />
                Texte
              </button>
              <button
                type="button"
                onClick={() => setMode('images')}
                className={[
                  'flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-sm font-medium transition-colors',
                  mode === 'images'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300',
                ].join(' ')}
              >
                <Images size={14} />
                Images
              </button>
            </div>
          </div>

          {mode === 'text' && (
            <div>
              <SectionLabel>Format de sortie</SectionLabel>
              <div className="flex gap-2">
                {(['txt', 'docx'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setOutputFormat(f)}
                    className={[
                      'flex-1 py-2 rounded-lg border text-sm font-medium transition-colors',
                      outputFormat === f
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300',
                    ].join(' ')}
                  >
                    {f === 'txt' ? 'Texte brut (.txt)' : 'Document Word (.docx)'}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <SectionLabel>Pages a traiter</SectionLabel>
            <label className="flex items-center gap-2 text-sm text-slate-700 mb-3">
              <input
                type="checkbox"
                checked={limitPages}
                onChange={(e) => setLimitPages(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Limiter a une plage de pages
            </label>
            {limitPages && (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={rangeStart}
                  onChange={(e) => setRangeStart(Number(e.target.value))}
                  className="w-20 px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm text-slate-400">a</span>
                <input
                  type="number"
                  min={rangeStart}
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(Number(e.target.value))}
                  className="w-20 px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>

          <button
            onClick={() => startMutation.mutate()}
            disabled={startMutation.isPending}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
          >
            {startMutation.isPending ? 'Lancement...' : 'Extraire'}
          </button>
        </Card>
      )}

      {step === 'processing' && (
        <ProgressBar label="Extraction en cours..." />
      )}

      {step === 'result' && operationId && (
        <div className="space-y-6">
          <ResultBanner
            message="Extraction terminee"
            onReset={reset}
            resetLabel="Nouvelle extraction"
          />

          {mode === 'text' ? (
            <>
              {outputFormat === 'txt' ? (
                <Card className="space-y-3">
                  <SectionLabel>Apercu du texte extrait</SectionLabel>
                  {textLoading ? (
                    <p className="text-sm text-slate-400">Chargement...</p>
                  ) : config?.text_found === false ? (
                    <p className="text-sm text-slate-500">
                      Aucun texte n'a ete detecte dans ce document. Il
                      s'agit probablement d'un document scanne sans calque
                      de texte.
                    </p>
                  ) : (
                    <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap text-sm text-slate-700 bg-slate-50 rounded-lg p-4 border border-slate-100">
                      {textPreview}
                    </pre>
                  )}
                </Card>
              ) : (
                <Card className="flex flex-col items-center gap-4 py-10">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                    <FileText size={22} className="text-blue-600" />
                  </div>
                  <p className="text-sm text-slate-500 text-center px-6">
                    {config?.text_found === false
                      ? "Aucun texte n'a ete detecte : le document Word genere est vide de contenu."
                      : 'Votre document Word est pret a etre telecharge.'}
                  </p>
                </Card>
              )}

              <button
                onClick={handleDownload}
                disabled={downloading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
              >
                {downloading ? 'Telechargement...' : 'Telecharger'}
              </button>
            </>
          ) : (
            <>
              {config?.image_count === 0 ? (
                <Card className="flex flex-col items-center gap-4 py-10">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                    <Images size={22} className="text-slate-400" />
                  </div>
                  <p className="text-sm text-slate-500 text-center px-6">
                    Aucune image n'a ete detectee dans ce document.
                  </p>
                </Card>
              ) : (
                <>
                  <Card className="space-y-3">
                    <SectionLabel>
                      {config?.image_count ?? 0} image
                      {(config?.image_count ?? 0) > 1 ? 's' : ''} extraite
                      {(config?.image_count ?? 0) > 1 ? 's' : ''}
                    </SectionLabel>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                      {operation?.output_files?.map((out) => (
                        <div
                          key={out.id}
                          className="group relative rounded-lg border border-slate-200 overflow-hidden bg-slate-50"
                        >
                          <img
                            src={extractApi.outputViewUrl(operationId, out.id)}
                            alt={out.filename}
                            className="w-full aspect-square object-cover"
                          />
                          <button
                            onClick={() =>
                              handleDownloadImage(out.id, out.filename)
                            }
                            className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/40 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <Download size={18} className="text-white" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <button
                    onClick={handleDownload}
                    disabled={downloading}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
                  >
                    {downloading
                      ? 'Telechargement...'
                      : "Telecharger tout (ZIP)"}
                  </button>
                </>
              )}
            </>
          )}
        </div>
      )}
    </main>
  )
}
