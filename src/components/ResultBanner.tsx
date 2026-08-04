import { CheckCircle2, RotateCcw } from 'lucide-react'

interface Props {
  message: string
  onReset: () => void
  resetLabel?: string
}

export default function ResultBanner({
  message,
  onReset,
  resetLabel = 'Recommencer',
}: Props) {
  return (
    <div className="flex items-center justify-between">
      <p className="flex items-center gap-2 text-sm font-medium text-green-700 bg-green-50 px-3 py-1.5 rounded-full border border-green-200">
        <CheckCircle2 size={14} />
        {message}
      </p>
      <button
        onClick={onReset}
        className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-700 transition-colors"
      >
        <RotateCcw size={12} />
        {resetLabel}
      </button>
    </div>
  )
}
