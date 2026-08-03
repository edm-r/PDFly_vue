import { Loader2 } from 'lucide-react'

interface Props {
  label?: string
}

export default function ProgressBar({ label = 'Traitement en cours...' }: Props) {
  return (
    <div className="flex flex-col items-center gap-4 py-8">
      <Loader2 size={32} className="animate-spin text-blue-600" />
      <p className="text-sm text-slate-600">{label}</p>
      <div className="w-64 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full w-1/2 bg-blue-500 rounded-full animate-[ping_1.5s_ease-in-out_infinite] origin-left" />
      </div>
    </div>
  )
}
