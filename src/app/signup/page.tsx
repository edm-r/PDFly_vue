'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Link from 'next/link'
import { UserPlus } from 'lucide-react'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import { authClient } from '../../lib/auth-client'
import { useToastStore } from '../../store/toastStore'
import posthog from '../../lib/posthog'

const schema = z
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

type FormValues = z.infer<typeof schema>

export default function Signup() {
  const toast = useToastStore()
  const [submitting, setSubmitting] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true)
    const { error } = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
    })
    setSubmitting(false)

    if (error) {
      posthog.capture('signup', { method: 'email', success: false })
      // spec section 9 : ne jamais reveler qu'une adresse est deja
      // associee a un compte de facon exploitable pour de
      // l'enumeration - message identique quel que soit le cas
      // d'erreur cote formulaire.
      toast.add(
        'error',
        "Impossible de creer le compte. Verifiez les informations saisies."
      )
      return
    }

    posthog.capture('signup', { method: 'email', success: true })

    setSubmittedEmail(values.email)
  }

  return (
    <main className="max-w-md mx-auto px-4 py-16">
      <PageHeader
        icon={UserPlus}
        title="Creer un compte"
        description="Conservez votre historique et acceder au palier Pro."
      />

      <Card className="space-y-5">
        {submittedEmail ? (
          <p className="text-sm text-slate-700">
            Un email de verification a ete envoye a {submittedEmail}. Cliquez
            sur le lien qu'il contient pour activer votre compte.
          </p>
        ) : (
          <>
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
                />
                {errors.name && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.name.message}
                  </p>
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
                  <p className="text-xs text-red-600 mt-1">
                    {errors.email.message}
                  </p>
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

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
              >
                {submitting ? 'Creation...' : 'Creer mon compte'}
              </button>
            </form>

            <p className="text-center text-sm text-slate-500">
              Deja un compte ?{' '}
              <Link href="/login" className="text-blue-600 hover:underline">
                Se connecter
              </Link>
            </p>
          </>
        )}
      </Card>
    </main>
  )
}
