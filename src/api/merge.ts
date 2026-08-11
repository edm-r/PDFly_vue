import client from './client'
import type { Operation, MergeConfigForm } from '../types'

export const mergeApi = {
  create: (files: File[]): Promise<Operation> => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    return client.post<Operation>('/merge/operations', form).then((r) => r.data)
  },

  addFiles: (id: string, files: File[]): Promise<Operation> => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    return client
      .post<Operation>(`/merge/operations/${id}/files`, form)
      .then((r) => r.data)
  },

  removeFile: (id: string, fileId: string): Promise<Operation> =>
    client
      .delete<Operation>(`/merge/operations/${id}/files/${fileId}`)
      .then((r) => r.data),

  get: (id: string): Promise<Operation> =>
    client.get<Operation>(`/merge/operations/${id}`).then((r) => r.data),

  updateOrder: (
    id: string,
    order: { id: string; order_index: number }[]
  ): Promise<Operation> =>
    client
      .patch<Operation>(`/merge/operations/${id}/order`, { order })
      .then((r) => r.data),

  saveConfig: (id: string, config: MergeConfigForm): Promise<Operation> =>
    client
      .post<Operation>(`/merge/operations/${id}/config`, config)
      .then((r) => r.data),

  start: (id: string): Promise<{ status: string }> =>
    client
      .post<{ status: string }>(`/merge/operations/${id}/start`)
      .then((r) => r.data),

  viewUrl: (id: string) => `/api/merge/operations/${id}/view`,

  download: (id: string) =>
    client
      .get(`/merge/operations/${id}/download`, { responseType: 'blob' })
      .then((r) => r.data as Blob),
}
