import { createAccessControl } from 'better-auth/plugins/access'
import { defaultStatements } from 'better-auth/plugins/admin/access'

// Matrice role/permission centralisee (spec section 8) : source de verite
// unique pour ce que chaque role peut faire au sein des routes Better Auth
// elles-memes (Next.js). Le backend Django, processus distinct partageant
// la meme base Postgres, applique sa PROPRE verification pour les
// endpoints /api/admin/* qu'il expose (voir backend/accounts/permissions.py) :
// les deux matrices doivent rester en phase, celle-ci etant la reference.
//
// Fusionne deux schemas distincts, dont la confusion a cause un bug reel
// constate en test : le schema RESERVE du plugin admin de Better Auth
// (ressources singulier "user"/"session", verifie par ses actions
// natives comme impersonateUser) et notre schema PROPRE a PDFly
// (ressources "users"/"sessions"/"dashboard"/"securityLogs", verifie par
// nos endpoints /api/admin/*). Passer uniquement notre schema personnalise
// au plugin admin ecrasait silencieusement le sien : l'action native
// impersonateUser echouait alors avec "You are not allowed to
// impersonate users", meme pour super_admin, faute de permission
// "user:impersonate" (singulier) - notre "users:impersonate" (pluriel)
// n'etant pas la meme chose du point de vue du plugin.
//
// Roles (spec 2.11) :
// - user       : aucune permission d'administration (valeur par defaut).
// - support    : lecture seule sur le tableau de bord, les utilisateurs et
//                les journaux de securite. Jamais d'ecriture, jamais
//                d'impersonation, jamais de revocation - y compris cote
//                actions natives Better Auth (user/session vides).
// - super_admin : lecture et ecriture completes, y compris impersonation
//                 et revocation de sessions, cote PDFly comme cote
//                 actions natives Better Auth.
export const statement = {
  ...defaultStatements,
  dashboard: ['read'],
  users: ['read', 'write', 'impersonate'],
  sessions: ['revoke'],
  securityLogs: ['read'],
} as const

export const ac = createAccessControl(statement)

export const userRole = ac.newRole({
  user: [],
  session: [],
})

export const supportRole = ac.newRole({
  user: [],
  session: [],
  dashboard: ['read'],
  users: ['read'],
  securityLogs: ['read'],
})

export const superAdminRole = ac.newRole({
  user: [
    'create', 'list', 'set-role', 'ban', 'impersonate',
    'delete', 'set-password', 'set-email', 'get', 'update',
  ],
  session: ['list', 'revoke', 'delete'],
  dashboard: ['read'],
  users: ['read', 'write', 'impersonate'],
  sessions: ['revoke'],
  securityLogs: ['read'],
})
