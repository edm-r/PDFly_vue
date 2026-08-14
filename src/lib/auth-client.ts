import { createAuthClient } from 'better-auth/react'
import { adminClient } from 'better-auth/client/plugins'
import { ac, userRole, supportRole, superAdminRole } from './permissions'

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL || 'http://localhost:3001',
  plugins: [
    adminClient({
      ac,
      roles: {
        user: userRole,
        support: supportRole,
        super_admin: superAdminRole,
      },
    }),
  ],
})

export const { signIn, signUp, signOut, useSession } = authClient
