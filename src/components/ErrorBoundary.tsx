'use client'

import { Component } from 'react'
import type { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/**
 * Evite la page blanche : toute exception non geree dans l'arbre React
 * est affichee sous forme de message lisible avec une action de reprise.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error('Erreur non geree dans l\'interface', error)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center mx-auto mb-5">
          <AlertTriangle size={22} className="text-red-600" />
        </div>
        <h1 className="text-lg font-semibold text-slate-900 mb-2">
          Une erreur est survenue
        </h1>
        <p className="text-sm text-slate-500 mb-6">
          L'interface a rencontre un probleme inattendu. Vous pouvez reprendre
          depuis le debut.
        </p>
        <button
          onClick={() => {
            this.setState({ error: null })
            window.location.href = '/'
          }}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          Retour a l'accueil
        </button>
      </div>
    )
  }
}
