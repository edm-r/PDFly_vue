export type OperationStatus = 'pending' | 'processing' | 'success' | 'failed'
export type OperationType = 'merge' | 'watermark'
export type WatermarkType = 'text' | 'image'
export type WatermarkPosition =
  | 'center'
  | 'top_left'
  | 'top_right'
  | 'bottom_left'
  | 'bottom_right'
  | 'tiled'
export type FontFamily = 'Helvetica' | 'Times-Roman' | 'Courier'

export interface InputFile {
  id: string
  original_filename: string
  order_index: number
  page_count: number | null
  uploaded_at: string
  thumbnail_url: string | null
}

export interface WatermarkConfig {
  id: string
  watermark_type: WatermarkType
  text_content: string | null
  font_family: FontFamily | null
  font_size: number | null
  color: string | null
  opacity: number
  rotation: number
  position: WatermarkPosition
  image_scale: number | null
  target_pages: number[]
}

export interface Operation {
  id: string
  type: OperationType
  status: OperationStatus
  created_at: string
  expires_at: string
  error_message: string | null
  input_files: InputFile[]
  watermark_config?: WatermarkConfig | null
}

export interface WatermarkConfigForm {
  watermark_type: WatermarkType
  text_content?: string
  font_family?: FontFamily
  font_size?: number
  color?: string
  opacity?: number
  rotation?: number
  position?: WatermarkPosition
  image_scale?: number
  target_pages?: number[]
}
