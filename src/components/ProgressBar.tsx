import { Loader2 } from 'lucide-react'
import Card from './Card'

interface Props {
  label?: string
}

export default function ProgressBar({ label = 'Traitement en cours...' }: Props) {
  return (
    <Card className="flex flex-col items-center gap-4 py-14">
      <Loader2 size={28} className="animate-spin text-blue-600" />
      <p className="text-sm font-medium text-slate-700">{label}</p>
      <div className="relative w-64 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className="absolute inset-y-0 bg-blue-500 rounded-full animate-indeterminate" />
      </div>
      <p className="text-xs text-slate-400">
        Cela peut prendre quelques instants selon la taille du fichier.
      </p>
    </Card>
  )
}
