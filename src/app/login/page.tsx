'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LogIn } from 'lucide-react'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import { authClient } from '../../lib/auth-client'
import { useToastStore } from '../../store/toastStore'
import posthog from '../../lib/posthog'

const schema = z.object({
  email: z.string().email('Adresse email invalide.'),
  password: z.string().min(1, 'Mot de passe requis.'),
})

type FormValues = z.infer<typeof schema>

export default function Login() {
  const toast = useToastStore()
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null)
  const [resending, setResending] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true)
    setUnverifiedEmail(null)
    const { error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    })
    setSubmitting(false)

    if (error) {
      posthog.capture('login', { method: 'email', success: false })
      // spec section 9 : message generique pour un identifiant ou mot
      // de passe incorrect, sans reveler lequel des deux est errone.
      if (error.code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(values.email)
        return
      }
      toast.add('error', 'Email ou mot de passe incorrect.')
      return
    }

    posthog.capture('login', { method: 'email', success: true })
    router.push('/')
    router.refresh()
  }

  const resendVerification = async () => {
    if (!unverifiedEmail) return
    setResending(true)
    const { error } = await authClient.sendVerificationEmail({
      email: unverifiedEmail,
      callbackURL: '/',
    })
    setResending(false)
    if (error) {
      toast.add('error', "Erreur lors de l'envoi de l'email.")
      return
    }
    toast.add('success', 'Email de verification renvoye.')
  }

  const signInWithGoogle = async () => {
    // Flux par redirection : le resultat (succes/echec) n'est connu
    // qu'apres le retour de Google, sur une autre page. Capture au
    // moment de l'initiation plutot que d'ajouter un suivi de callback
    // dedie pour un succes/echec differe.
    posthog.capture('login', { method: 'google', success: true })
    await authClient.signIn.social({ provider: 'google', callbackURL: '/' })
  }

  return (
    <main className="max-w-md mx-auto px-4 py-16">
      <PageHeader
        icon={LogIn}
        title="Connexion"
        description="Retrouvez votre historique et votre abonnement."
      />

      <Card className="space-y-5">
        {unverifiedEmail ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              Votre adresse email n'est pas encore verifiee. Verifiez votre
              boite de reception, ou renvoyez l'email de verification.
            </p>
            <button
              onClick={resendVerification}
              disabled={resending}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
            >
              {resending ? 'Envoi...' : "Renvoyer l'email de verification"}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Email
              </label>
              <input
                type="email"
                {...register('email')}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoComplete="email"
              />
              {errors.email && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-slate-700">
                  Mot de passe
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-blue-600 hover:underline"
                >
                  Mot de passe oublie
                </Link>
              </div>
              <input
                type="password"
                {...register('password')}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoComplete="current-password"
              />
              {errors.password && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
            >
              {submitting ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>
        )}

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-slate-200" />
          <span className="text-xs text-slate-400">ou</span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>

        <button
          onClick={signInWithGoogle}
          className="w-full py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium rounded-xl transition-colors"
        >
          Continuer avec Google
        </button>

        <p className="text-center text-sm text-slate-500">
          Pas encore de compte ?{' '}
          <Link href="/signup" className="text-blue-600 hover:underline">
            Creer un compte
          </Link>
        </p>
      </Card>
    </main>
  )
}
