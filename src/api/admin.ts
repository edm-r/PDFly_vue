import client from './client'

export interface AdminUser {
  id: string
  email: string
  name: string
  role: 'user' | 'support' | 'super_admin'
  banned: boolean | null
  email_verified: boolean
  created_at: string
  last_seen_at: string | null
  subscription_plan: 'free' | 'pro'
}

export interface AdminUserDetail extends AdminUser {
  sessions: {
    id: string
    created_at: string
    expires_at: string
    ip_address: string | null
    user_agent: string | null
    impersonated_by: string | null
  }[]
  operation_count: number
}

export interface AdminDashboard {
  active_operations: number
  operations_last_24h: number
  success_rate_last_24h: number | null
  signups_today: number
  plan_distribution: { free: number; pro: number }
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface AuditLogEntry {
  id: string
  actor: string | null
  actor_email: string | null
  action: string
  target_type: string | null
  target_id: string | null
  metadata: Record<string, unknown>
  ip_address: string | null
  created_at: string
}

export interface FeatureRanking {
  module: string
  started: number
  completed: number
  completion_rate: number
}

export const adminApi = {
  dashboard: (): Promise<AdminDashboard> =>
    client.get<AdminDashboard>('/admin/dashboard').then((r) => r.data),

  listUsers: (params: {
    search?: string
    role?: string
    page?: number
  }): Promise<Paginated<AdminUser>> =>
    client
      .get<Paginated<AdminUser>>('/admin/users', { params })
      .then((r) => r.data),

  getUser: (id: string): Promise<AdminUserDetail> =>
    client.get<AdminUserDetail>(`/admin/users/${id}`).then((r) => r.data),

  updateRole: (
    id: string,
    role: string
  ): Promise<{ id: string; role: string }> =>
    client
      .patch<{ id: string; role: string }>(`/admin/users/${id}/role`, {
        role,
      })
      .then((r) => r.data),

  revokeSessions: (id: string): Promise<{ revoked_count: number }> =>
    client
      .post<{ revoked_count: number }>(
        `/admin/users/${id}/revoke-sessions`
      )
      .then((r) => r.data),

  impersonate: (id: string): Promise<{ user_id: string; email: string }> =>
    client
      .post<{ user_id: string; email: string }>(
        `/admin/users/${id}/impersonate`
      )
      .then((r) => r.data),

  securityLogs: (params: {
    action?: string
    page?: number
  }): Promise<Paginated<AuditLogEntry>> =>
    client
      .get<Paginated<AuditLogEntry>>('/admin/security-logs', { params })
      .then((r) => r.data),

  analyticsFeatures: (): Promise<{ features: FeatureRanking[] }> =>
    client
      .get<{ features: FeatureRanking[] }>('/admin/analytics/features')
      .then((r) => r.data),

  analyticsMap: (): Promise<{
    configured: boolean
    countries: { country: string; n: number }[]
  }> =>
    client
      .get('/admin/analytics/map')
      .then((r) => r.data),
}
