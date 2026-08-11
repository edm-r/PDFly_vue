import client from './client'
import type { Operation, ExtractConfigForm } from '../types'

export const extractApi = {
  create: (files: File[]): Promise<Operation> => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    return client
      .post<Operation>('/extract/operations', form)
      .then((r) => r.data)
  },

  get: (id: string): Promise<Operation> =>
    client.get<Operation>(`/extract/operations/${id}`).then((r) => r.data),

  saveConfig: (id: string, config: ExtractConfigForm): Promise<Operation> =>
    client
      .post<Operation>(`/extract/operations/${id}/config`, config)
      .then((r) => r.data),

  start: (id: string): Promise<{ status: string }> =>
    client
      .post<{ status: string }>(`/extract/operations/${id}/start`)
      .then((r) => r.data),

  getExtractedText: (id: string): Promise<string> =>
    client
      .get(`/extract/operations/${id}/view`, { responseType: 'text' })
      .then((r) => r.data as string),

  viewUrl: (id: string) => `/api/extract/operations/${id}/view`,

  outputViewUrl: (id: string, outputId: string) =>
    `/api/extract/operations/${id}/outputs/${outputId}/view`,

  downloadOutput: (id: string, outputId: string) =>
    client
      .get(`/extract/operations/${id}/outputs/${outputId}/download`, {
        responseType: 'blob',
      })
      .then((r) => r.data as Blob),

  download: (id: string) =>
    client
      .get(`/extract/operations/${id}/download`, { responseType: 'blob' })
      .then((r) => r.data as Blob),
}
