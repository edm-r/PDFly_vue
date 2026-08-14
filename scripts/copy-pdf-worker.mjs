// Copie le worker pdf.js dans public/ a chaque installation, pour rester
// en phase avec la version de pdfjs-dist (dependance transitive de
// react-pdf) reellement installee, plutot que de laisser une copie figee
// se desynchroniser silencieusement lors d'une future mise a jour.
// Voir src/lib/pdfWorker.ts pour le contexte complet de ce choix.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const src = path.join(root, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs')
const publicDir = path.join(root, 'public')
const dest = path.join(publicDir, 'pdf.worker.min.mjs')

if (!existsSync(src)) {
  console.warn(
    `[copy-pdf-worker] fichier source introuvable (${src}), etape ignoree.`
  )
} else {
  // public/ peut ne pas encore exister (ex. etape Docker qui n'a copie
  // que package*.json + scripts/ avant `npm ci`, pour beneficier du
  // cache de couches sur l'installation des dependances) : la creer au
  // besoin plutot que d'echouer avec ENOENT.
  mkdirSync(publicDir, { recursive: true })
  copyFileSync(src, dest)
  console.log('[copy-pdf-worker] pdf.worker.min.mjs copie dans public/')
}
