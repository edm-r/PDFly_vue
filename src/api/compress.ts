import client from './client'
import type { Operation, CompressionLevel } from '../types'

export const compressApi = {
  create: (files: File[]): Promise<Operation> => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    return client
      .post<Operation>('/compress/operations', form)
      .then((r) => r.data)
  },

  get: (id: string): Promise<Operation> =>
    client.get<Operation>(`/compress/operations/${id}`).then((r) => r.data),

  saveConfig: (id: string, level: CompressionLevel): Promise<Operation> =>
    client
      .post<Operation>(`/compress/operations/${id}/config`, {
        compression_level: level,
      })
      .then((r) => r.data),

  start: (id: string): Promise<{ status: string }> =>
    client
      .post<{ status: string }>(`/compress/operations/${id}/start`)
      .then((r) => r.data),

  viewUrl: (id: string) => `/api/compress/operations/${id}/view`,

  download: (id: string) =>
    client
      .get(`/compress/operations/${id}/download`, { responseType: 'blob' })
      .then((r) => r.data as Blob),
}
