import client from './client'

export interface QuotaStatus {
  plan: 'free' | 'pro'
  monthly_limit: number | null
  monthly_used: number | null
  max_file_size: number
}

export const accountApi = {
  usage: (): Promise<QuotaStatus> =>
    client.get<QuotaStatus>('/accounts/usage').then((r) => r.data),
}
