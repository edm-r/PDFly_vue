'use client'

import { X, CheckCircle, AlertCircle, Info } from 'lucide-react'
import { useToastStore } from '../store/toastStore'
import type { ToastType } from '../store/toastStore'

const styles: Record<
  ToastType,
  { bg: string; icon: React.FC<{ size?: number; className?: string }> }
> = {
  success: { bg: 'bg-green-50 border-green-200 text-green-800', icon: CheckCircle },
  error: { bg: 'bg-red-50 border-red-200 text-red-800', icon: AlertCircle },
  info: { bg: 'bg-blue-50 border-blue-200 text-blue-800', icon: Info },
}

export default function ToastContainer() {
  const { toasts, remove } = useToastStore()

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full">
      {toasts.map((t) => {
        const { bg, icon: Icon } = styles[t.type]
        return (
          <div
            key={t.id}
            className={`flex items-start gap-3 px-4 py-3 rounded-lg border shadow-md ${bg}`}
          >
            <Icon size={18} className="shrink-0 mt-0.5" />
            <p className="text-sm flex-1">{t.message}</p>
            <button
              onClick={() => remove(t.id)}
              className="shrink-0 opacity-60 hover:opacity-100"
            >
              <X size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
