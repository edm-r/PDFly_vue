'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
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
  UserCircle,
  LogIn,
  LayoutDashboard,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useSession } from '../lib/auth-client'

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
  const pathname = usePathname()
  const { data, isPending } = useSession()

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
        href="/"
        className="flex items-center justify-center md:justify-start h-14 px-0 md:px-5 border-b border-slate-200 shrink-0"
      >
        <span className="hidden md:inline font-semibold text-slate-900 text-lg tracking-tight">
          PDFly
        </span>
        <span className="md:hidden font-semibold text-slate-900 text-lg">
          P
        </span>
      </Link>

      <nav className="flex-1 py-4 px-2 md:px-3 space-y-1 overflow-y-auto">
        <Link href="/" title="Accueil" className={linkClass(pathname === '/')}>
          <HomeIcon size={18} className="shrink-0" />
          <span className="hidden md:inline">Accueil</span>
        </Link>

        {LINKS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            href={to}
            title={label}
            className={linkClass(pathname === to)}
          >
            <Icon size={18} className="shrink-0" />
            <span className="hidden md:inline">{label}</span>
          </Link>
        ))}
      </nav>

      <div className="p-2 md:p-3 border-t border-slate-200 space-y-1">
        {isPending ? null : data?.user ? (
          <>
            {(data.user.role === 'support' ||
              data.user.role === 'super_admin') && (
              <Link
                href="/admin"
                title="Administration"
                className={linkClass(pathname.startsWith('/admin'))}
              >
                <LayoutDashboard size={18} className="shrink-0" />
                <span className="hidden md:inline">Administration</span>
              </Link>
            )}
            <Link
              href="/account"
              title="Mon compte"
              className={linkClass(pathname === '/account')}
            >
              <UserCircle size={18} className="shrink-0" />
              <span className="hidden md:inline truncate">
                {data.user.name}
              </span>
            </Link>
          </>
        ) : (
          <Link
            href="/login"
            title="Se connecter"
            className={linkClass(pathname === '/login')}
          >
            <LogIn size={18} className="shrink-0" />
            <span className="hidden md:inline">Se connecter</span>
          </Link>
        )}
      </div>
    </aside>
  )
}
