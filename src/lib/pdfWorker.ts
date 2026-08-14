import { pdfjs } from 'react-pdf'

// Sous Vite, `new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url)`
// laissait Vite resoudre et copier l'asset automatiquement. Le bundler de
// Next.js ne resout pas ce motif de la meme facon pour un module de
// node_modules : le fichier worker est donc copie dans public/ (garde en
// phase via le script "postinstall" de package.json) et reference ici par
// un chemin public simple, portable quel que soit le bundler.
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
