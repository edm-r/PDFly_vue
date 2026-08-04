import { useCallback, useState } from 'react'
import { Upload } from 'lucide-react'

interface Props {
  onFiles: (files: File[]) => void
  multiple?: boolean
  accept?: string
  disabled?: boolean
  label?: string
  sublabel?: string
}

export default function DropZone({
  onFiles,
  multiple = true,
  accept = '.pdf,application/pdf',
  disabled = false,
  label = 'Deposez vos fichiers PDF ici',
  sublabel = 'ou cliquez pour selectionner',
}: Props) {
  const [dragging, setDragging] = useState(false)

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragging(false)
      if (disabled) return
      const items = Array.from(e.dataTransfer.files).filter((f) =>
        f.type === 'application/pdf' || f.name.endsWith('.pdf')
      )
      if (items.length) onFiles(items)
    },
    [disabled, onFiles]
  )

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const items = Array.from(e.target.files ?? [])
      if (items.length) onFiles(items)
      e.target.value = ''
    },
    [onFiles]
  )

  return (
    <label
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={[
        'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed',
        'cursor-pointer transition-colors px-6 py-12 select-none',
        disabled
          ? 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-60'
          : dragging
          ? 'border-blue-500 bg-blue-50'
          : 'border-slate-300 bg-white hover:border-blue-400 hover:bg-blue-50/40',
      ].join(' ')}
    >
      <div
        className={[
          'w-14 h-14 rounded-full flex items-center justify-center transition-colors',
          dragging ? 'bg-blue-100' : 'bg-slate-100',
        ].join(' ')}
      >
        <Upload
          size={24}
          className={dragging ? 'text-blue-600' : 'text-slate-400'}
        />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <p className="text-xs text-slate-500 mt-0.5">{sublabel}</p>
      </div>
      <input
        type="file"
        multiple={multiple}
        accept={accept}
        disabled={disabled}
        onChange={handleChange}
        className="sr-only"
      />
    </label>
  )
}
