# Build Next.js en sortie "standalone" (next.config.ts) : contrairement
# a l'ancienne version Vite de ce Dockerfile, l'image finale doit faire
# tourner un vrai processus Node (les routes serveur Better Auth sous
# /api/auth/*, spec section 3.1), pas simplement servir des fichiers
# statiques via nginx.

FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
# scripts/ doit etre present avant `npm ci` : le hook postinstall
# (package.json) execute scripts/copy-pdf-worker.mjs automatiquement a
# l'installation, un `npm ci` avec uniquement package*.json echoue donc
# avec MODULE_NOT_FOUND sans ce fichier.
COPY scripts/ ./scripts/
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Variables factices au moment du build uniquement : Better Auth est
# instancie au chargement du module (frontend/src/lib/auth.ts) et exige
# un secret non vide, meme si aucune route n'est reellement appelee
# pendant `next build`. Les vraies valeurs sont fournies a l'execution
# par docker-compose.prod.yml, jamais figees dans l'image.
ENV BETTER_AUTH_SECRET="build-time-placeholder-not-used-at-runtime"
ENV DATABASE_URL="postgres://build:build@localhost:5432/build"
# Contrairement a BETTER_AUTH_SECRET/DATABASE_URL ci-dessus (lues au
# demarrage du serveur Node, donc reconfigurables a l'execution), les
# variables NEXT_PUBLIC_* sont statiquement inlinees dans le bundle
# client par `next build` - leur valeur a l'execution du conteneur n'a
# alors plus aucun effet sur le code deja compile. Constate en test reel
# (smoke-test MEP du 2026-08-14) : sans elles, `next build` retombait sur
# les valeurs par defaut codees en dur dans les sources (ex.
# http://localhost:3001 dans src/lib/auth-client.ts), et le navigateur
# tentait de joindre ce port au lieu de la vraie origine. Doivent donc
# etre fournies ici, comme arguments de build (docker-compose.prod.yml),
# pas seulement comme variables d'environnement du conteneur en
# execution.
ARG NEXT_PUBLIC_BETTER_AUTH_URL
ARG NEXT_PUBLIC_POSTHOG_KEY
ARG NEXT_PUBLIC_POSTHOG_HOST
ENV NEXT_PUBLIC_BETTER_AUTH_URL=$NEXT_PUBLIC_BETTER_AUTH_URL
ENV NEXT_PUBLIC_POSTHOG_KEY=$NEXT_PUBLIC_POSTHOG_KEY
ENV NEXT_PUBLIC_POSTHOG_HOST=$NEXT_PUBLIC_POSTHOG_HOST
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT=3000
CMD ["node", "server.js"]
