import client from './client'
import type { Operation, RotateConfigForm } from '../types'

export const rotateApi = {
  create: (files: File[]): Promise<Operation> => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    return client
      .post<Operation>('/rotate/operations', form)
      .then((r) => r.data)
  },

  get: (id: string): Promise<Operation> =>
    client.get<Operation>(`/rotate/operations/${id}`).then((r) => r.data),

  saveConfig: (id: string, config: RotateConfigForm): Promise<Operation> =>
    client
      .post<Operation>(`/rotate/operations/${id}/config`, config)
      .then((r) => r.data),

  start: (id: string): Promise<{ status: string }> =>
    client
      .post<{ status: string }>(`/rotate/operations/${id}/start`)
      .then((r) => r.data),

  originalFileUrl: (id: string, fileId: string) =>
    `/api/rotate/operations/${id}/files/${fileId}/original`,

  viewUrl: (id: string) => `/api/rotate/operations/${id}/view`,

  download: (id: string) =>
    client
      .get(`/rotate/operations/${id}/download`, { responseType: 'blob' })
      .then((r) => r.data as Blob),
}
