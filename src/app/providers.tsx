'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Suspense, useState } from 'react'
import Sidebar from '../components/Sidebar'
import ToastContainer from '../components/Toast'
import ErrorBoundary from '../components/ErrorBoundary'
import ImpersonationBanner from '../components/ImpersonationBanner'
import PostHogPageview from '../lib/PostHogPageview'

// Composant client regroupant tout ce qui necessite l'interactivite du
// navigateur (contexte React Query, navigation active de la sidebar,
// gestion d'etat des toasts, limite d'erreur). Separe du layout racine
// (server component) pour que ce dernier reste aussi leger que possible :
// seul ce qui a reellement besoin du runtime client l'utilise.
export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, staleTime: 0 },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={null}>
        <PostHogPageview />
      </Suspense>
      <ImpersonationBanner />
      <div className="min-h-screen flex">
        <Sidebar />
        <div className="flex-1 min-w-0">
          <ErrorBoundary>{children}</ErrorBoundary>
        </div>
      </div>
      <ToastContainer />
    </QueryClientProvider>
  )
}
