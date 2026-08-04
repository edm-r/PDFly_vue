import { RotateCcw } from 'lucide-react'

interface Props {
  info: string
  onReset: () => void
  resetLabel?: string
}

export default function StepToolbar({
  info,
  onReset,
  resetLabel = 'Recommencer',
}: Props) {
  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-slate-600">{info}</p>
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
