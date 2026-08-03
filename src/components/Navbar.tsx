import { Link, useLocation } from 'react-router-dom'
import { FileStack, Stamp } from 'lucide-react'

export default function Navbar() {
  const { pathname } = useLocation()

  const navLink = (to: string, label: string, Icon: React.FC<{ size?: number; className?: string }>) => {
    const active = pathname === to
    return (
      <Link
        to={to}
        className={[
          'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
          active
            ? 'bg-blue-50 text-blue-700'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
        ].join(' ')}
      >
        <Icon size={16} />
        {label}
      </Link>
    )
  }

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="font-semibold text-slate-900 text-lg tracking-tight">
          PDFly
        </Link>
        <nav className="flex items-center gap-1">
          {navLink('/merge', 'Fusion', FileStack)}
          {navLink('/watermark', 'Filigrane', Stamp)}
        </nav>
      </div>
    </header>
  )
}
