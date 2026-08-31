import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Proxifie cote serveur les routes des 8 modules PDF et de l'administration
// vers Django, exactement comme le faisait avant lui le proxy Vite puis
// nginx : le navigateur ne voit qu'une seule origine, aucun appel API
// existant (src/api/*.ts) n'a besoin de connaitre l'URL reelle du backend.
//
// Implemente ici (proxy.ts - "middleware" a ete renomme "proxy" en
// Next.js 16, cf. AGENTS.md) plutot que via `rewrites()` dans
// next.config.ts : les destinations de `rewrites()` sont resolues une
// seule fois pendant `next build` (le manifeste de routage est figee a ce
// moment-la), donc toute valeur lue depuis process.env.API_INTERNAL_URL a
// cet instant reste figee, meme si la variable d'environnement du
// conteneur en execution differe ensuite. Constate en test reel (smoke-test
// MEP du 2026-08-12) : les requetes /api/admin/* tentaient de joindre
// localhost:8001 (valeur de frontend/.env au moment du build) au lieu de
// http://api:8000 (valeur reelle fournie par docker-compose.prod.yml a
// l'execution) - tous les modules PDF et l'administration en etaient
// affectes. Proxy s'execute a chaque requete dans le vrai processus
// Node.js du conteneur (cf. section "Runtime" de la doc), donc
// process.env y est lu a l'execution, jamais au build.
const DJANGO_API_PREFIXES = [
  'core',
  'merge',
  'watermark',
  'compress',
  'split',
  'rotate',
  'protect',
  'extract',
  'metadata',
  'accounts',
  'admin',
]

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const matchesDjangoPrefix = DJANGO_API_PREFIXES.some(
    (prefix) => pathname === `/api/${prefix}` || pathname.startsWith(`/api/${prefix}/`)
  )
  if (!matchesDjangoPrefix) {
    return NextResponse.next()
  }

  const apiInternalUrl = process.env.API_INTERNAL_URL || 'http://localhost:8001'
  return NextResponse.rewrite(new URL(`${pathname}${search}`, apiInternalUrl))
}

// Liste figee (et non derivee de DJANGO_API_PREFIXES par .map()) : le
// matcher doit rester statiquement analysable au moment du build (cf. doc
// Next.js - "matcher values need to be constants"), une valeur calculee
// n'offre aucune garantie d'etre reconnue par cette analyse.
export const config = {
  matcher: [
    '/api/core/:path*',
    '/api/merge/:path*',
    '/api/watermark/:path*',
    '/api/compress/:path*',
    '/api/split/:path*',
    '/api/rotate/:path*',
    '/api/protect/:path*',
    '/api/extract/:path*',
    '/api/metadata/:path*',
    '/api/accounts/:path*',
    '/api/admin/:path*',
  ],
}
