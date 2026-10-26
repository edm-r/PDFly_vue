import { useState, useCallback } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import { ChevronLeft, ChevronRight, Download, Loader2, RefreshCw } from 'lucide-react'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

interface Props {
  url: string
  onDownload: () => void
  downloading?: boolean
}

export default function PDFViewer(props: Props) {
  // Une autre sortie PDF doit repartir a la premiere page avec un nouvel etat.
  return <PDFViewerDocument key={props.url} {...props} />
}

function PDFViewerDocument({ url, onDownload, downloading = false }: Props) {
  const [numPages, setNumPages] = useState<number>(0)
  const [page, setPage] = useState(1)
  const [previewError, setPreviewError] = useState(false)

  const onLoadSuccess = useCallback(
    ({ numPages }: { numPages: number }) => {
      setNumPages(numPages)
    },
    []
  )

  const onPreviewError = useCallback(() => setPreviewError(true), [])

  const retryPreview = () => {
    setNumPages(0)
    setPage(1)
    setPreviewError(false)
  }

  const loadingIndicator = (
    <div
      role="status"
      aria-label="Chargement de l’aperçu"
      className="flex items-center justify-center h-96 text-slate-400"
    >
      <Loader2 size={32} className="animate-spin" />
    </div>
  )

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        {previewError ? (
          <div role="alert" className="flex flex-col items-center justify-center gap-4 min-h-64 p-6 text-center">
            <p className="text-sm text-slate-600">
              Impossible d’afficher l’aperçu. Vous pouvez réessayer ou télécharger le PDF.
            </p>
            <button
              type="button"
              onClick={retryPreview}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Réessayer
            </button>
          </div>
        ) : (
          <Document
            file={url}
            onLoadSuccess={onLoadSuccess}
            onSourceError={onPreviewError}
            onLoadError={onPreviewError}
            loading={loadingIndicator}
          >
            <Page
              pageNumber={page}
              width={672}
              renderTextLayer={false}
              renderAnnotationLayer={false}
              onLoadError={onPreviewError}
              onRenderError={onPreviewError}
              loading={loadingIndicator}
            />
          </Document>
        )}
      </div>

      <div className="flex items-center justify-between w-full max-w-2xl gap-4">
        <div className="flex items-center gap-2">
          {numPages > 0 && !previewError && (
            <>
              <button
                aria-label="Page précédente"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-sm text-slate-600 min-w-[80px] text-center">
                Page {page} / {numPages}
              </span>
              <button
                aria-label="Page suivante"
                onClick={() => setPage((p) => Math.min(numPages, p + 1))}
                disabled={page >= numPages}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </>
          )}
        </div>

        <button
          onClick={onDownload}
          disabled={downloading}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors"
        >
          {downloading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Download size={16} />
          )}
          Telecharger
        </button>
      </div>
    </div>
  )
}
