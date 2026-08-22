'use client'

import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  FileSearch,
  FileText,
  ScanText,
  ScanSearch,
  Images,
  Download,
} from 'lucide-react'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import PDFViewer from '../../components/PDFViewer'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import StepToolbar from '../../components/StepToolbar'
import ResultBanner from '../../components/ResultBanner'
import SectionLabel from '../../components/SectionLabel'
import AuthModal from '../../components/AuthModal'
import { extractApi } from '../../api/extract'
import { useDownloadWithAuth } from '../../hooks/useDownloadWithAuth'
import { useToastStore } from '../../store/toastStore'
import type {
  Operation,
  ExtractMode,
  ExtractOutputFormat,
  OcrLanguage,
} from '../../types'

type Step = 'upload' | 'configure' | 'processing' | 'result'

const MODES: {
  value: ExtractMode
  label: string
  description: string
  icon: typeof FileText
}[] = [
  {
    value: 'text_classic',
    label: 'Extraction classique',
    description: 'Rapide, lit uniquement la couche texte deja presente.',
    icon: FileText,
  },
  {
    value: 'text_auto_ocr',
    label: 'OCR automatique',
    description: "OCR uniquement sur les pages scannees sans texte.",
    icon: ScanText,
  },
  {
    value: 'searchable_pdf',
    label: 'PDF recherchable',
    description: 'Transforme un scan en PDF au texte selectionnable.',
    icon: ScanSearch,
  },
  {
    value: 'images',
    label: 'Images',
    description: "Extrait toutes les images embarquees du document.",
    icon: Images,
  },
]

const isTextMode = (m: ExtractMode) =>
  m === 'text_classic' || m === 'text_auto_ocr'
const isOcrMode = (m: ExtractMode) =>
  m === 'text_auto_ocr' || m === 'searchable_pdf'

export default function Extract() {
  const toast = useToastStore()

  const [operationId, setOperationId] = useState<string | null>(null)
  const [fileCount, setFileCount] = useState(0)
  const [step, setStep] = useState<Step>('upload')

  const [mode, setMode] = useState<ExtractMode>('text_classic')
  const [outputFormat, setOutputFormat] = useState<ExtractOutputFormat>('txt')
  const [ocrLanguage, setOcrLanguage] = useState<OcrLanguage>('fra')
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
      isTextMode(mode) &&
      outputFormat === 'txt' &&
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
  }, [step, operation, mode, outputFormat, textPreview, textLoading, operationId])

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
          output_format: isTextMode(mode) ? outputFormat : undefined,
          ocr_language: isOcrMode(mode) ? ocrLanguage : undefined,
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
    setMode('text_classic')
    setOutputFormat('txt')
    setOcrLanguage('fra')
    setLimitPages(false)
    setRangeStart(1)
    setRangeEnd(1)
    setTextPreview(null)
    setTextLoading(false)
  }, [])

  const {
    downloading,
    handleDownload: downloadOperation,
    showAuthModal,
    closeAuthModal,
    handleAuthenticated,
    pendingOperationId,
    moduleKey,
  } = useDownloadWithAuth(extractApi.download, (id) => id, {
    moduleKey: 'extract',
    filename: () =>
      mode === 'images'
        ? 'images.zip'
        : mode === 'searchable_pdf'
        ? 'searchable.pdf'
        : outputFormat === 'docx'
        ? 'extracted.docx'
        : 'extracted.txt',
    downloadType: () => (mode === 'images' ? 'archive' : 'single'),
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

  const {
    handleDownload: downloadImageRaw,
    showAuthModal: showImageAuthModal,
    closeAuthModal: closeImageAuthModal,
    handleAuthenticated: handleImageAuthenticated,
    pendingOperationId: imagePendingOperationId,
    moduleKey: imageModuleKey,
  } = useDownloadWithAuth(extractApi.downloadOutput, (id) => id, {
    moduleKey: 'extract',
    filename: (_id, outputId) =>
      operation?.output_files?.find((o) => o.id === outputId)?.filename ??
      'image.jpg',
    onSuccess: () => {},
    onError: (msg) => toast.add('error', msg),
  })

  const handleDownloadImage = useCallback(
    (outputId: string) => {
      if (!operationId) return
      downloadImageRaw(operationId, outputId)
    },
    [operationId, downloadImageRaw]
  )

  const config = operation?.extract_config

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <PageHeader
        icon={FileSearch}
        title="Extraction de contenu et OCR"
        description="Recuperez le texte, transformez un scan en PDF recherchable, ou extrayez les images d'un document."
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
            <SectionLabel>Mode</SectionLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setMode(m.value)}
                  className={[
                    'flex items-start gap-3 text-left px-3 py-2.5 rounded-lg border transition-colors',
                    mode === m.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-slate-200 bg-white hover:border-slate-300',
                  ].join(' ')}
                >
                  <m.icon
                    size={16}
                    className={[
                      'shrink-0 mt-0.5',
                      mode === m.value ? 'text-blue-600' : 'text-slate-400',
                    ].join(' ')}
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-800">
                      {m.label}
                    </span>
                    <span className="block text-xs text-slate-500 mt-0.5">
                      {m.description}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          {isTextMode(mode) && (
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

          {isOcrMode(mode) && (
            <div>
              <SectionLabel>Langue de l'OCR</SectionLabel>
              <div className="flex gap-2">
                {(['fra', 'eng'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setOcrLanguage(lang)}
                    className={[
                      'flex-1 py-2 rounded-lg border text-sm font-medium transition-colors',
                      ocrLanguage === lang
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300',
                    ].join(' ')}
                  >
                    {lang === 'fra' ? 'Francais' : 'English'}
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
        <ProgressBar label="Traitement en cours..." />
      )}

      {step === 'result' && operationId && (
        <div className="space-y-6">
          <ResultBanner
            message="Extraction terminee"
            onReset={reset}
            resetLabel="Nouvelle extraction"
          />

          {mode === 'searchable_pdf' && (
            <>
              {typeof config?.ocr_pages_count === 'number' && (
                <p className="text-xs text-slate-400 text-center">
                  {config.ocr_pages_count} page
                  {config.ocr_pages_count > 1 ? 's' : ''} traitee
                  {config.ocr_pages_count > 1 ? 's' : ''} par OCR.
                </p>
              )}
              <PDFViewer
                url={extractApi.viewUrl(operationId)}
                onDownload={handleDownload}
                downloading={downloading}
              />
            </>
          )}

          {isTextMode(mode) && (
            <>
              {outputFormat === 'txt' ? (
                <Card className="space-y-3">
                  <div className="flex items-center justify-between">
                    <SectionLabel>Apercu du texte extrait</SectionLabel>
                    {mode === 'text_auto_ocr' &&
                      typeof config?.ocr_pages_count === 'number' && (
                        <span className="text-xs text-slate-400">
                          {config.ocr_pages_count} page
                          {config.ocr_pages_count > 1 ? 's' : ''} par OCR
                        </span>
                      )}
                  </div>
                  {textLoading ? (
                    <p className="text-sm text-slate-400">Chargement...</p>
                  ) : config?.text_found === false ? (
                    <p className="text-sm text-slate-500">
                      Aucun texte n'a ete detecte dans ce document, meme
                      apres tentative de reconnaissance.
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
          )}

          {mode === 'images' && (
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
                            onClick={() => handleDownloadImage(out.id)}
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

      {showAuthModal && (
        <AuthModal
          onClose={closeAuthModal}
          onAuthenticated={handleAuthenticated}
          moduleKey={moduleKey}
          operationId={pendingOperationId}
        />
      )}
      {showImageAuthModal && (
        <AuthModal
          onClose={closeImageAuthModal}
          onAuthenticated={handleImageAuthenticated}
          moduleKey={imageModuleKey}
          operationId={imagePendingOperationId}
        />
      )}
    </main>
  )
}
