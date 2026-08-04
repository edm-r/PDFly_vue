import client from './client'
import type { Operation, ProtectAction, ProtectConfigForm } from '../types'

export const protectApi = {
  create: (files: File[], action: ProtectAction): Promise<Operation> => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    form.append('action', action)
    return client
      .post<Operation>('/protect/operations', form)
      .then((r) => r.data)
  },

  get: (id: string): Promise<Operation> =>
    client.get<Operation>(`/protect/operations/${id}`).then((r) => r.data),

  saveConfig: (id: string, config: ProtectConfigForm): Promise<Operation> =>
    client
      .post<Operation>(`/protect/operations/${id}/config`, config)
      .then((r) => r.data),

  start: (
    id: string,
    password: string,
    ownerPassword?: string
  ): Promise<{ status: string }> =>
    client
      .post<{ status: string }>(`/protect/operations/${id}/start`, {
        password,
        owner_password: ownerPassword,
      })
      .then((r) => r.data),

  viewUrl: (id: string) => `/api/protect/operations/${id}/view`,

  download: (id: string) =>
    client
      .get(`/protect/operations/${id}/download`, { responseType: 'blob' })
      .then((r) => r.data as Blob),
}
