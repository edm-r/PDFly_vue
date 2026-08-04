import client from './client'
import type { Operation, SplitConfigForm } from '../types'

export const splitApi = {
  create: (file: File): Promise<Operation> => {
    const form = new FormData()
    form.append('files', file)
    return client
      .post<Operation>('/split/operations', form)
      .then((r) => r.data)
  },

  get: (id: string): Promise<Operation> =>
    client.get<Operation>(`/split/operations/${id}`).then((r) => r.data),

  saveConfig: (id: string, config: SplitConfigForm): Promise<Operation> =>
    client
      .post<Operation>(`/split/operations/${id}/config`, config)
      .then((r) => r.data),

  start: (id: string): Promise<{ status: string }> =>
    client
      .post<{ status: string }>(`/split/operations/${id}/start`)
      .then((r) => r.data),

  originalFileUrl: (id: string, fileId: string) =>
    `/api/split/operations/${id}/files/${fileId}/original`,

  outputViewUrl: (id: string, outputId: string) =>
    `/api/split/operations/${id}/outputs/${outputId}/view`,

  downloadOutput: (id: string, outputId: string) =>
    client
      .get(`/split/operations/${id}/outputs/${outputId}/download`, {
        responseType: 'blob',
      })
      .then((r) => r.data as Blob),

  download: (id: string) =>
    client
      .get(`/split/operations/${id}/download`, { responseType: 'blob' })
      .then((r) => r.data as Blob),
}
