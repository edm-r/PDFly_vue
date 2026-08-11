import client from './client'
import type { Operation, WatermarkConfigForm } from '../types'

export const watermarkApi = {
  create: (files: File[]): Promise<Operation> => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    return client
      .post<Operation>('/watermark/operations', form)
      .then((r) => r.data)
  },

  get: (id: string): Promise<Operation> =>
    client
      .get<Operation>(`/watermark/operations/${id}`)
      .then((r) => r.data),

  removeFile: (id: string, fileId: string): Promise<Operation> =>
    client
      .delete<Operation>(`/watermark/operations/${id}/files/${fileId}`)
      .then((r) => r.data),

  updateOrder: (
    id: string,
    order: { id: string; order_index: number }[]
  ): Promise<Operation> =>
    client
      .patch<Operation>(`/watermark/operations/${id}/order`, { order })
      .then((r) => r.data),

  saveConfig: (
    id: string,
    config: WatermarkConfigForm,
    imageFile?: File | null
  ): Promise<Operation> => {
    const form = new FormData()
    Object.entries(config).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        form.append(k, Array.isArray(v) ? JSON.stringify(v) : String(v))
      }
    })
    if (imageFile) form.append('watermark_image', imageFile)
    return client
      .post<Operation>(`/watermark/operations/${id}/config`, form)
      .then((r) => r.data)
  },

  preview: (
    id: string,
    config: WatermarkConfigForm,
    imageFile?: File | null,
    previewPage = 1
  ): Promise<{ blob: Blob; totalPages: number }> => {
    const form = new FormData()
    Object.entries(config).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        form.append(k, Array.isArray(v) ? JSON.stringify(v) : String(v))
      }
    })
    if (imageFile) form.append('watermark_image', imageFile)
    form.append('preview_page', String(previewPage))
    return client
      .post(`/watermark/operations/${id}/preview`, form, {
        responseType: 'blob',
      })
      .then((r) => ({
        blob: r.data as Blob,
        totalPages: Number(r.headers['x-total-pages'] ?? 1),
      }))
  },

  start: (id: string): Promise<{ status: string }> =>
    client
      .post<{ status: string }>(`/watermark/operations/${id}/start`)
      .then((r) => r.data),

  viewUrl: (id: string) => `/api/watermark/operations/${id}/view`,

  download: (id: string) =>
    client
      .get(`/watermark/operations/${id}/download`, { responseType: 'blob' })
      .then((r) => r.data as Blob),
}
