'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, LogIn } from 'lucide-react'
import Card from './Card'
import { authClient } from '../lib/auth-client'
import posthog from '../lib/posthog'

// Pop-up de connexion/creation de compte ouverte au clic sur
// "Telecharger" par un utilisateur non connecte (spec : le traitement
// PDF reste accessible anonymement, seul le telechargement du resultat
// requiert une session valide). Reprend les memes appels Better Auth et
// les memes messages que les pages /login et /signup completes, sans
// navigation complete : `onAuthenticated` n'est appele qu'une fois une
// session reellement etablie (jamais apres une simple creation de
// compte, dont l'email doit encore etre verifie avant toute connexion -
// meme contrainte que la page /login, cf. EMAIL_NOT_VERIFIED).
//
// Google OAuth : flux par redirection complete de la page (contrairement
// a email/mot de passe, qui reste sur place). Pour ne pas perdre le
// fichier deja traite au retour de Google, le callbackURL pointe vers
// /auth/resume?operation=<id>&module=<cle> plutot que vers la page
// module elle-meme (dont l'etat React - fichiers, etape - est de toute
// facon perdu par la redirection complete) : cette page dediee rattache
// l'operation au compte puis propose un lien de telechargement direct,
// sans dependre du tout de l'etat de la page d'origine.

const loginSchema = z.object({
  email: z.string().email('Adresse email invalide.'),
  password: z.string().min(1, 'Mot de passe requis.'),
})

const signupSchema = z
  .object({
    name: z.string().min(1, 'Nom requis.'),
    email: z.string().email('Adresse email invalide.'),
    password: z.string().min(8, 'Au moins 8 caracteres.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas.',
    path: ['confirmPassword'],
  })

type LoginValues = z.infer<typeof loginSchema>
type SignupValues = z.infer<typeof signupSchema>

interface Props {
  onClose: () => void
  onAuthenticated: () => void
  // Necessaires uniquement pour construire le callbackURL de Google
  // (voir commentaire en tete de fichier) - moduleKey correspond au
  // segment de route du module (ex. 'merge'), identique au prefixe de
  // son API Django.
  moduleKey: string
  operationId: string | null
}

function LoginForm({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [submitting, setSubmitting] = useState(false)
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null)
  const [resending, setResending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (values: LoginValues) => {
    setSubmitting(true)
    setFormError(null)
    setUnverifiedEmail(null)
    const { error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    })
    setSubmitting(false)

    if (error) {
      posthog.capture('login', { method: 'email', success: false })
      if (error.code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(values.email)
        return
      }
      setFormError('Email ou mot de passe incorrect.')
      return
    }

    posthog.capture('login', { method: 'email', success: true })
    onAuthenticated()
  }

  const resendVerification = async () => {
    if (!unverifiedEmail) return
    setResending(true)
    const { error } = await authClient.sendVerificationEmail({
      email: unverifiedEmail,
      callbackURL: '/',
    })
    setResending(false)
    setFormError(
      error ? "Erreur lors de l'envoi de l'email." : 'Email de verification renvoye.'
    )
  }

  if (unverifiedEmail) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-700">
          Votre adresse email n'est pas encore verifiee. Verifiez votre boite
          de reception, ou renvoyez l'email de verification.
        </p>
        {formError && <p className="text-xs text-slate-500">{formError}</p>}
        <button
          onClick={resendVerification}
          disabled={resending}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-colors"
        >
          {resending ? 'Envoi...' : "Renvoyer l'email de verification"}
        </button>
      </div>
    )
  }

  return (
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
          autoFocus
        />
        {errors.email && (
          <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Mot de passe
        </label>
        <input
          type="password"
          {...register('password')}
          className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          autoComplete="current-password"
        />
        {errors.password && (
          <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>
        )}
      </div>

      {formError && <p className="text-xs text-red-600">{formError}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-colors"
      >
        {submitting ? 'Connexion...' : 'Se connecter'}
      </button>
    </form>
  )
}

function SignupForm() {
  const [submitting, setSubmitting] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupValues>({ resolver: zodResolver(signupSchema) })

  const onSubmit = async (values: SignupValues) => {
    setSubmitting(true)
    setFormError(null)
    const { error } = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
    })
    setSubmitting(false)

    if (error) {
      posthog.capture('signup', { method: 'email', success: false })
      setFormError(
        'Impossible de creer le compte. Verifiez les informations saisies.'
      )
      return
    }

    posthog.capture('signup', { method: 'email', success: true })
    setSubmittedEmail(values.email)
  }

  if (submittedEmail) {
    // Pas de session etablie a ce stade (email non verifie) : le
    // telechargement en attente reste en pause jusqu'a ce que
    // l'utilisateur revienne se connecter apres verification - cf.
    // commentaire en tete de fichier.
    return (
      <p className="text-sm text-slate-700">
        Un email de verification a ete envoye a {submittedEmail}. Cliquez sur
        le lien qu'il contient, puis revenez vous connecter pour recevoir le
        lien de telechargement.
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Nom
        </label>
        <input
          type="text"
          {...register('name')}
          className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          autoComplete="name"
          autoFocus
        />
        {errors.name && (
          <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>
        )}
      </div>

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
          <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Mot de passe
        </label>
        <input
          type="password"
          {...register('password')}
          className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          autoComplete="new-password"
        />
        {errors.password && (
          <p className="text-xs text-red-600 mt-1">
            {errors.password.message}
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Confirmer le mot de passe
        </label>
        <input
          type="password"
          {...register('confirmPassword')}
          className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          autoComplete="new-password"
        />
        {errors.confirmPassword && (
          <p className="text-xs text-red-600 mt-1">
            {errors.confirmPassword.message}
          </p>
        )}
      </div>

      {formError && <p className="text-xs text-red-600">{formError}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-colors"
      >
        {submitting ? 'Creation...' : 'Creer mon compte'}
      </button>
    </form>
  )
}

export default function AuthModal({
  onClose,
  onAuthenticated,
  moduleKey,
  operationId,
}: Props) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const signInWithGoogle = async () => {
    if (!operationId) return
    posthog.capture('login', { method: 'google', success: true })
    const callbackURL = `/auth/resume?operation=${operationId}&module=${moduleKey}`
    await authClient.signIn.social({ provider: 'google', callbackURL })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
        <Card className="relative space-y-5">
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
          >
            <X size={18} />
          </button>

          <div className="flex items-center gap-3 pr-6">
            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
              <LogIn size={18} className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {mode === 'login' ? 'Connexion requise' : 'Creer un compte'}
              </h2>
              <p className="text-sm text-slate-500">
                Connectez-vous pour telecharger votre fichier. Le lien vous
                sera aussi envoye par email.
              </p>
            </div>
          </div>

          {mode === 'login' ? (
            <LoginForm onAuthenticated={onAuthenticated} />
          ) : (
            <SignupForm />
          )}

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-xs text-slate-400">ou</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <button
            onClick={signInWithGoogle}
            className="w-full py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-xl transition-colors"
          >
            Continuer avec Google
          </button>

          <p className="text-center text-sm text-slate-500">
            {mode === 'login' ? (
              <>
                Pas encore de compte ?{' '}
                <button
                  onClick={() => setMode('signup')}
                  className="text-blue-600 hover:underline"
                >
                  Creer un compte
                </button>
              </>
            ) : (
              <>
                Deja un compte ?{' '}
                <button
                  onClick={() => setMode('login')}
                  className="text-blue-600 hover:underline"
                >
                  Se connecter
                </button>
              </>
            )}
          </p>
        </Card>
      </div>
    </div>
  )
}
