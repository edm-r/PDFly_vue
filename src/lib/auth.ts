import { betterAuth } from 'better-auth'
import { admin } from 'better-auth/plugins'
import { nextCookies } from 'better-auth/next-js'
import { Pool } from 'pg'
import { Resend } from 'resend'
import { ac, userRole, supportRole, superAdminRole } from './permissions'

// Resend n'est instancie que si une cle API reelle est fournie : en son
// absence (developpement sans compte Resend cree), les emails sont
// simplement journalises en console plutot que de faire echouer
// l'inscription ou la reinitialisation de mot de passe. Voir
// docs/test-reports pour le rappel des comptes tiers a creer avant la
// mise en production reelle (Resend, Google OAuth, PostHog).
const resendApiKey = process.env.RESEND_API_KEY
const resend = resendApiKey ? new Resend(resendApiKey) : null
const emailFrom = process.env.EMAIL_FROM || 'PDFly <no-reply@pdfly.app>'

async function sendEmail(to: string, subject: string, html: string) {
  if (!resend) {
    console.warn(
      `[auth] RESEND_API_KEY absent : email "${subject}" a ${to} non envoye (log uniquement).\n${html}`
    )
    return
  }
  await resend.emails.send({ from: emailFrom, to, subject, html })
}

export const auth = betterAuth({
  database: new Pool({
    connectionString:
      process.env.DATABASE_URL ||
      'postgres://pdfly:pdfly@localhost:5433/pdfly',
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3001',

  // Les ID generes par Better Auth sont des UUID plutot que le format
  // court par defaut (nanoid-like) : la spec (section 5.12) attend un
  // "id (UUID, identifiant partage avec la table utilisateur de Better
  // Auth)", coherent avec l'UUID utilise par tous les autres modeles
  // PDFly (section 5), et necessaire pour que Operation.user (cle
  // etrangere Django, section 3.1) pointe vers un type de colonne
  // homogene.
  advanced: {
    database: {
      generateId: () => crypto.randomUUID(),
    },
  },

  emailAndPassword: {
    enabled: true,
    // Compte non verifie : acces restreint (spec 2.11) applique cote
    // Django via le pont de session (accounts/permissions.py), pas ici -
    // Better Auth autorise la connexion, Django decide ensuite ce qu'un
    // compte non verifie peut faire.
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail(
        user.email,
        'Reinitialisation de votre mot de passe PDFly',
        `<p>Cliquez sur ce lien pour choisir un nouveau mot de passe (valide 1 heure) :</p><p><a href="${url}">${url}</a></p><p>Si vous n'etes pas a l'origine de cette demande, ignorez cet email.</p>`
      )
    },
    resetPasswordTokenExpiresIn: 60 * 60,
  },

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail(
        user.email,
        'Verifiez votre adresse email PDFly',
        `<p>Cliquez sur ce lien pour verifier votre adresse email :</p><p><a href="${url}">${url}</a></p>`
      )
    },
  },

  socialProviders: {
    // Actif uniquement si GOOGLE_CLIENT_ID/SECRET sont renseignes (compte
    // Google Cloud Console a creer par l'operateur - voir
    // .env.prod.example) ; Better Auth ignore silencieusement un
    // fournisseur dont les identifiants sont vides plutot que de planter
    // au demarrage.
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    },
  },

  user: {
    additionalFields: {
      // role (user/support/super_admin) est deja fourni nativement par le
      // plugin admin ci-dessous (colonne "role" standard) : pas besoin de
      // le redeclarer ici. created_at est deja la colonne native
      // createdAt de Better Auth, lue telle quelle cote Django plutot que
      // dupliquee. last_seen_at est en revanche propre a PDFly (spec
      // 5.12), mis a jour par Django a chaque requete authentifiee (le
      // pont de session, pas Better Auth, possede ce cycle de vie).
      last_seen_at: {
        type: 'date',
        required: false,
        input: false,
      },
    },
  },

  plugins: [
    admin({
      defaultRole: 'user',
      adminRoles: ['support', 'super_admin'],
      ac,
      roles: {
        user: userRole,
        support: supportRole,
        super_admin: superAdminRole,
      },
      // Duree de la session d'impersonation : bornee pour qu'un
      // super_admin ne reste jamais indefiniment connecte au nom d'un
      // utilisateur par oubli.
      impersonationSessionDuration: 60 * 60,
    }),
    // Doit rester le DERNIER plugin de la liste (exigence documentee de
    // Better Auth) : permet aux Server Actions Next.js d'ecrire les
    // cookies de session directement via next/headers, en plus du chemin
    // normal par route handler HTTP deja couvert par toNextJsHandler.
    nextCookies(),
  ],
})
