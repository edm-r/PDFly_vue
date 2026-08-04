export type OperationStatus = 'pending' | 'processing' | 'success' | 'failed'
export type OperationType =
  | 'merge'
  | 'watermark'
  | 'compress'
  | 'split'
  | 'rotate'
  | 'protect'
  | 'extract'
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
  uploaded_at?: string
  thumbnail_url?: string | null
}

export interface OutputFile {
  id: string
  filename: string
  order_index: number
  page_count: number | null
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

export type CompressionLevel = 'low' | 'balanced' | 'maximum' | 'lossless'

export interface CompressionConfig {
  compression_level: CompressionLevel
  original_size_bytes: number
  compressed_size_bytes: number | null
}

export type SplitMode = 'ranges' | 'every_n_pages' | 'page_selection'

export interface PageRange {
  start: number
  end: number
}

export interface SplitConfig {
  split_mode: SplitMode
  page_ranges: PageRange[]
  pages_per_split: number | null
  selected_pages: number[]
}

export type RotationMode = 'whole_document' | 'per_page'

export interface RotateConfig {
  rotation_mode: RotationMode
  global_rotation: number | null
  page_rotations: Record<string, number>
}

export type ProtectAction = 'protect' | 'unlock'
export type EncryptionAlgorithm = 'aes_128' | 'aes_256'

export interface ProtectConfig {
  action: ProtectAction
  encryption_algorithm: EncryptionAlgorithm
  allow_printing: boolean
  allow_copying: boolean
}

export type ExtractMode = 'text' | 'images'
export type ExtractOutputFormat = 'txt' | 'docx'

export interface ExtractConfig {
  extract_mode: ExtractMode
  output_format: ExtractOutputFormat | null
  page_range: PageRange[]
  text_found: boolean | null
  image_count: number | null
}

export interface Operation {
  id: string
  type: OperationType
  status: OperationStatus
  created_at: string
  expires_at: string
  error_message: string | null
  input_files: InputFile[]
  output_files?: OutputFile[]
  watermark_config?: WatermarkConfig | null
  compression_config?: CompressionConfig | null
  split_config?: SplitConfig | null
  rotate_config?: RotateConfig | null
  protect_config?: ProtectConfig | null
  extract_config?: ExtractConfig | null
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

export interface SplitConfigForm {
  split_mode: SplitMode
  page_ranges?: PageRange[]
  pages_per_split?: number
  selected_pages?: number[]
}

export interface RotateConfigForm {
  rotation_mode: RotationMode
  global_rotation?: number
  page_rotations?: Record<string, number>
}

export interface ProtectConfigForm {
  encryption_algorithm: EncryptionAlgorithm
  allow_printing: boolean
  allow_copying: boolean
}

export interface ExtractConfigForm {
  extract_mode: ExtractMode
  output_format?: ExtractOutputFormat
  page_range?: PageRange[]
}
