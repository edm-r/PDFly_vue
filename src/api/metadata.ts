import client from './client'
import type { Operation, MetadataConfigForm } from '../types'

export const metadataApi = {
  create: (files: File[]): Promise<Operation> => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    return client
      .post<Operation>('/metadata/operations', form)
      .then((r) => r.data)
  },

  get: (id: string): Promise<Operation> =>
    client.get<Operation>(`/metadata/operations/${id}`).then((r) => r.data),

  saveConfig: (id: string, config: MetadataConfigForm): Promise<Operation> =>
    client
      .post<Operation>(`/metadata/operations/${id}/config`, config)
      .then((r) => r.data),

  start: (id: string): Promise<{ status: string }> =>
    client
      .post<{ status: string }>(`/metadata/operations/${id}/start`)
      .then((r) => r.data),

  viewUrl: (id: string) => `/api/metadata/operations/${id}/view`,

  download: (id: string) =>
    client
      .get(`/metadata/operations/${id}/download`, { responseType: 'blob' })
      .then((r) => r.data as Blob),
}
