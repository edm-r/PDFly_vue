'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Link from 'next/link'
import { KeyRound } from 'lucide-react'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import { authClient } from '../../lib/auth-client'

const schema = z.object({
  email: z.string().email('Adresse email invalide.'),
})

type FormValues = z.infer<typeof schema>

export default function ForgotPassword() {
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true)
    // Better Auth ne revele jamais si l'adresse correspond ou non a un
    // compte existant (protection contre l'enumeration, spec section
    // 9) : le message affiche ci-dessous est donc toujours le meme,
    // que la requete reussisse ou non cote serveur.
    await authClient.requestPasswordReset({
      email: values.email,
      redirectTo: '/reset-password',
    })
    setSubmitting(false)
    setSubmitted(true)
  }

  return (
    <main className="max-w-md mx-auto px-4 py-16">
      <PageHeader
        icon={KeyRound}
        title="Mot de passe oublie"
        description="Recevez un lien de reinitialisation par email."
      />

      <Card className="space-y-5">
        {submitted ? (
          <p className="text-sm text-slate-700">
            Si cette adresse correspond a un compte, un email contenant un
            lien de reinitialisation vient d'etre envoye. Le lien reste
            valide une heure.
          </p>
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

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
            >
              {submitting ? 'Envoi...' : 'Envoyer le lien'}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-slate-500">
          <Link href="/login" className="text-blue-600 hover:underline">
            Retour a la connexion
          </Link>
        </p>
      </Card>
    </main>
  )
}
