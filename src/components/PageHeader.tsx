import type { LucideIcon } from 'lucide-react'

interface Props {
  icon: LucideIcon
  title: string
  description: string
}

export default function PageHeader({ icon: Icon, title, description }: Props) {
  return (
    <div className="flex items-start gap-4 mb-8">
      <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
        <Icon size={20} className="text-blue-600" />
      </div>
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold text-slate-900 mb-1">
          {title}
        </h1>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
    </div>
  )
}
