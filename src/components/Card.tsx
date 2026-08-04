import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
  className?: string
}

export default function Card({ children, className = '' }: Props) {
  return (
    <div
      className={[
        'bg-white rounded-2xl border border-slate-200 p-6 sm:p-8',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  )
}
