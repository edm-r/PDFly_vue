import { useState, useCallback } from 'react'
import type { ReactNode, MouseEvent, KeyboardEvent } from 'react'
import { Document, Page } from 'react-pdf'
import { Loader2 } from 'lucide-react'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import '../lib/pdfWorker'
import { useDisableSessionRecording } from '../lib/useDisableSessionRecording'

interface Props {
  url: string
  onPagesLoaded?: (numPages: number) => void
  isSelected?: (pageNumber: number) => boolean
  rotationOf?: (pageNumber: number) => number
  onPageClick?: (pageNumber: number, event: MouseEvent) => void
  renderOverlay?: (pageNumber: number) => ReactNode
}

/**
 * Grille de vignettes rendues cote client via react-pdf, page par page.
 * Reutilisee par les modules decoupage (selection de pages) et rotation
 * (rotation individuelle par page). Le rendu est effectue directement dans
 * le navigateur a partir du fichier original, sans generation serveur de
 * vignette par page.
 */
export default function PageThumbnailGrid({
  url,
  onPagesLoaded,
  isSelected,
  rotationOf,
  onPageClick,
  renderOverlay,
}: Props) {
  useDisableSessionRecording()
  const [numPages, setNumPages] = useState(0)

  const onLoadSuccess = useCallback(
    ({ numPages }: { numPages: number }) => {
      setNumPages(numPages)
      onPagesLoaded?.(numPages)
    },
    [onPagesLoaded]
  )

  const handleKeyDown = (pageNumber: number) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onPageClick?.(pageNumber, e as unknown as MouseEvent)
    }
  }

  return (
    <Document
      file={url}
      onLoadSuccess={onLoadSuccess}
      loading={
        <div className="flex items-center justify-center py-16">
          <Loader2 size={24} className="animate-spin text-slate-300" />
        </div>
      }
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {Array.from({ length: numPages }, (_, i) => i + 1).map(
          (pageNumber) => {
            const selected = isSelected?.(pageNumber) ?? false
            const rotation = rotationOf?.(pageNumber) ?? 0
            return (
              <div
                key={pageNumber}
                role="button"
                tabIndex={0}
                onClick={(e) => onPageClick?.(pageNumber, e)}
                onKeyDown={handleKeyDown(pageNumber)}
                className={[
                  'relative flex flex-col items-center gap-1.5 rounded-lg',
                  'border-2 p-2 transition-colors bg-white cursor-pointer',
                  selected
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-200 hover:border-slate-300',
                ].join(' ')}
              >
                <div
                  className="overflow-hidden rounded border border-slate-100 shadow-sm"
                  style={{
                    transform: `rotate(${rotation}deg)`,
                    transition: 'transform 0.15s ease',
                  }}
                >
                  <Page
                    pageNumber={pageNumber}
                    width={140}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                    loading={
                      <div className="w-[140px] h-[198px] flex items-center justify-center bg-slate-50">
                        <Loader2
                          size={16}
                          className="animate-spin text-slate-300"
                        />
                      </div>
                    }
                  />
                </div>
                <span className="text-xs text-slate-500">{pageNumber}</span>
                {renderOverlay?.(pageNumber)}
              </div>
            )
          }
        )}
      </div>
    </Document>
  )
}
