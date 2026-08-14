import type { NextConfig } from 'next'

// Le proxy vers Django (modules PDF + administration) vit dans
// src/proxy.ts, pas ici : les destinations de `rewrites()` sont resolues
// une seule fois pendant `next build`, ce qui figerait definitivement la
// valeur de process.env.API_INTERNAL_URL lue au build plutot qu'a
// l'execution du conteneur (voir le commentaire en tete de src/proxy.ts
// pour le detail du bug reel que cela a cause).
const nextConfig: NextConfig = {
  // Genere un dossier .next/standalone autonome (dependances de
  // production copiees, pas besoin de node_modules complet ni du code
  // source dans l'image finale) : c'est le mode recommande par Next.js
  // pour un déploiement Docker minimal (voir frontend/Dockerfile).
  output: 'standalone',
}

export default nextConfig
