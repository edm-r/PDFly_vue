'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { KeyRound } from 'lucide-react'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import { authClient } from '../../lib/auth-client'
import { useToastStore } from '../../store/toastStore'

const schema = z
  .object({
    newPassword: z.string().min(8, 'Au moins 8 caracteres.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas.',
    path: ['confirmPassword'],
  })

type FormValues = z.infer<typeof schema>

function ResetPasswordForm() {
  const toast = useToastStore()
  const router = useRouter()
  // Le lien recu par email pointe vers /reset-password?token=... (jeton
  // valide une heure, a usage unique - voir frontend/src/lib/auth.ts,
  // resetPasswordTokenExpiresIn). Better Auth verifie deja la validite
  // du jeton avant meme d'atteindre cette page (redirection cote
  // serveur en cas de jeton expire ou deja utilise) ; un jeton absent
  // ici signifie que la page a ete ouverte directement, sans lien.
  const token = useSearchParams().get('token')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: FormValues) => {
    if (!token) return
    setSubmitting(true)
    const { error } = await authClient.resetPassword({
      newPassword: values.newPassword,
      token,
    })
    setSubmitting(false)

    if (error) {
      toast.add(
        'error',
        'Ce lien de reinitialisation est expire ou deja utilise.'
      )
      return
    }

    setDone(true)
    setTimeout(() => router.push('/login'), 2000)
  }

  return (
    <main className="max-w-md mx-auto px-4 py-16">
      <PageHeader
        icon={KeyRound}
        title="Nouveau mot de passe"
        description="Choisissez un nouveau mot de passe pour votre compte."
      />

      <Card className="space-y-5">
        {!token ? (
          <p className="text-sm text-slate-700">
            Ce lien est invalide. Demandez un nouveau lien de
            reinitialisation depuis la page{' '}
            <Link
              href="/forgot-password"
              className="text-blue-600 hover:underline"
            >
              mot de passe oublie
            </Link>
            .
          </p>
        ) : done ? (
          <p className="text-sm text-slate-700">
            Mot de passe mis a jour. Redirection vers la connexion...
          </p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Nouveau mot de passe
              </label>
              <input
                type="password"
                {...register('newPassword')}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoComplete="new-password"
              />
              {errors.newPassword && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.newPassword.message}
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

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
            >
              {submitting ? 'Mise a jour...' : 'Mettre a jour le mot de passe'}
            </button>
          </form>
        )}
      </Card>
    </main>
  )
}

export default function ResetPassword() {
  // useSearchParams() exige une frontiere Suspense en rendu statique
  // (App Router) : sans elle, `next build` echoue au prerendu de cette
  // page plutot que de se contenter d'un rendu cote client.
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  )
}
