import { Link, useLocation } from 'react-router-dom'
import {
  Home as HomeIcon,
  FileStack,
  Stamp,
  Gauge,
  Scissors,
  RotateCw,
  Lock,
  FileSearch,
  Tags,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import BrandLogo from './BrandLogo'

const LINKS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/merge', label: 'Fusion', icon: FileStack },
  { to: '/watermark', label: 'Filigrane', icon: Stamp },
  { to: '/compress', label: 'Compression', icon: Gauge },
  { to: '/split', label: 'Decoupage', icon: Scissors },
  { to: '/rotate', label: 'Rotation', icon: RotateCw },
  { to: '/protect', label: 'Protection', icon: Lock },
  { to: '/extract', label: 'Extraction', icon: FileSearch },
  { to: '/metadata', label: 'Metadonnees', icon: Tags },
]

export default function Sidebar() {
  const { pathname } = useLocation()

  const linkClass = (active: boolean) =>
    [
      'flex items-center justify-center md:justify-start gap-3',
      'px-0 md:px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
      active
        ? 'bg-blue-50 text-blue-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    ].join(' ')

  return (
    <aside className="sticky top-0 h-screen shrink-0 w-16 md:w-60 bg-white border-r border-slate-200 flex flex-col">
      <Link
        to="/"
        aria-label="PDFly — Accueil"
        className="flex items-center justify-center md:justify-start h-16 px-0 md:px-5 border-b border-slate-200 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-blue-600"
      >
        <BrandLogo
          compactOnMobile
          decorative
          className="h-8 w-8 md:h-[39px] md:w-[124px]"
        />
      </Link>

      <nav aria-label="Outils PDF" className="flex-1 py-4 px-2 md:px-3 space-y-1 overflow-y-auto">
        <Link
          to="/"
          title="Accueil"
          aria-label="Accueil"
          aria-current={pathname === '/' ? 'page' : undefined}
          className={linkClass(pathname === '/')}
        >
          <HomeIcon size={18} className="shrink-0" />
          <span className="hidden md:inline">Accueil</span>
        </Link>

        {LINKS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            title={label}
            aria-label={label}
            aria-current={pathname === to ? 'page' : undefined}
            className={linkClass(pathname === to)}
          >
            <Icon size={18} className="shrink-0" />
            <span className="hidden md:inline">{label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  )
}
