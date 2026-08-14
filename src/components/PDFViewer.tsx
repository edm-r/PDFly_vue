import { useState, useCallback } from 'react'
import { Document, Page } from 'react-pdf'
import { ChevronLeft, ChevronRight, Download, Loader2 } from 'lucide-react'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import '../lib/pdfWorker'
import { useDisableSessionRecording } from '../lib/useDisableSessionRecording'

interface Props {
  url: string
  onDownload: () => void
  downloading?: boolean
}

export default function PDFViewer({ url, onDownload, downloading = false }: Props) {
  useDisableSessionRecording()
  const [numPages, setNumPages] = useState<number>(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const onLoadSuccess = useCallback(
    ({ numPages }: { numPages: number }) => {
      setNumPages(numPages)
      setLoading(false)
    },
    []
  )

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        {loading && (
          <div className="flex items-center justify-center h-96 text-slate-400">
            <Loader2 size={32} className="animate-spin" />
          </div>
        )}
        <Document
          file={url}
          onLoadSuccess={onLoadSuccess}
          loading={null}
          className={loading ? 'hidden' : ''}
        >
          <Page
            pageNumber={page}
            width={672}
            renderTextLayer={false}
            renderAnnotationLayer={false}
            loading={
              <div className="flex items-center justify-center h-96">
                <Loader2 size={24} className="animate-spin text-slate-300" />
              </div>
            }
          />
        </Document>
      </div>

      <div className="flex items-center justify-between w-full max-w-2xl gap-4">
        <div className="flex items-center gap-2">
          <button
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
            onClick={() => setPage((p) => Math.min(numPages, p + 1))}
            disabled={page >= numPages}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight size={16} />
          </button>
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
