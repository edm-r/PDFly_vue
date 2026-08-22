'use client'

import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useForm, Controller, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Stamp,
  Upload,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import DropZone from '../../components/DropZone'
import FileList from '../../components/FileList'
import ProgressBar from '../../components/ProgressBar'
import PDFViewer from '../../components/PDFViewer'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import StepToolbar from '../../components/StepToolbar'
import ResultBanner from '../../components/ResultBanner'
import SectionLabel from '../../components/SectionLabel'
import AuthModal from '../../components/AuthModal'
import { watermarkApi } from '../../api/watermark'
import { useDownloadWithAuth } from '../../hooks/useDownloadWithAuth'
import { useDisableSessionRecording } from '../../lib/useDisableSessionRecording'
import { useToastStore } from '../../store/toastStore'
import type { Operation, InputFile, WatermarkConfigForm } from '../../types'

type Step = 'upload' | 'configure' | 'processing' | 'result'

const schema = z.object({
  watermark_type: z.enum(['text', 'image']),
  text_content: z.string().optional(),
  font_family: z.enum(['Helvetica', 'Times-Roman', 'Courier']).optional(),
  font_size: z.coerce.number().min(6).max(200).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  opacity: z.coerce.number().min(0).max(100),
  rotation: z.coerce.number(),
  position: z.enum([
    'center', 'top_left', 'top_right', 'bottom_left', 'bottom_right', 'tiled',
  ]),
  image_scale: z.coerce.number().min(0.05).max(2).optional(),
})
type FormValues = z.infer<typeof schema>

const POSITIONS = [
  { value: 'center', label: 'Centre' },
  { value: 'top_left', label: 'Haut gauche' },
  { value: 'top_right', label: 'Haut droite' },
  { value: 'bottom_left', label: 'Bas gauche' },
  { value: 'bottom_right', label: 'Bas droite' },
  { value: 'tiled', label: 'Mosaique' },
]

const inputClass =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white'

/**
 * Defini au niveau module et non dans le composant : une fonction declaree
 * dans le corps du composant produit un nouveau type a chaque rendu, ce qui
 * force React a demonter puis remonter les champs et fait perdre le focus
 * de la saisie a chaque frappe.
 */
function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  )
}

export default function Watermark() {
  // spec 2.13 : l'apercu de filigrane affiche un rendu reel du document
  // de l'utilisateur (image <img>, pas PDFViewer) - desactive ici pour
  // toute la duree de vie de la page plutot que pilote finement par
  // etape, PDFViewer (etape resultat) appelant deja le meme hook de son
  // cote.
  useDisableSessionRecording()
  const toast = useToastStore()

  const [operationId, setOperationId] = useState<string | null>(null)
  const [localFiles, setLocalFiles] = useState<InputFile[]>([])
  const [step, setStep] = useState<Step>('upload')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewPage, setPreviewPage] = useState(1)
  const [previewTotalPages, setPreviewTotalPages] = useState(1)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      watermark_type: 'text',
      font_family: 'Helvetica',
      font_size: 48,
      color: '#000000',
      opacity: 30,
      rotation: 45,
      position: 'center',
      image_scale: 0.3,
    },
  })

  const liveValues = useWatch({ control }) as FormValues
  const watermarkType = liveValues.watermark_type

  const { data: operation } = useQuery<Operation>({
    queryKey: ['watermark', operationId],
    queryFn: () => watermarkApi.get(operationId!),
    enabled: !!operationId && step === 'processing',
    refetchInterval: (query) => {
      const s = query.state.data?.status
      return s === 'success' || s === 'failed' ? false : 2000
    },
  })

  useEffect(() => {
    if (!operation) return
    if (operation.status === 'success') setStep('result')
    if (operation.status === 'failed') {
      toast.add('error', operation.error_message ?? 'Le traitement a echoue.')
      setStep('configure')
    }
  }, [operation?.status])

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => watermarkApi.create(files),
    onSuccess: (op) => {
      setOperationId(op.id)
      setLocalFiles([...op.input_files])
      setStep('configure')
    },
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add('error', e.response?.data?.error ?? "Erreur lors de l'import.")
    },
  })

  const startMutation = useMutation({
    mutationFn: (data: FormValues) => {
      const cfg: WatermarkConfigForm = {
        watermark_type: data.watermark_type,
        ...(data.watermark_type === 'text'
          ? {
              text_content: data.text_content,
              font_family: data.font_family,
              font_size: data.font_size,
              color: data.color,
            }
          : { image_scale: data.image_scale }),
        opacity: data.opacity,
        rotation: data.rotation,
        position: data.position,
      }
      // On persiste d'abord l'ordre affiche : la tache Celery concatene les
      // fichiers selon order_index, pas selon l'ordre d'upload initial.
      const order = localFiles.map((f, i) => ({ id: f.id, order_index: i }))
      return watermarkApi
        .updateOrder(operationId!, order)
        .then(() => watermarkApi.saveConfig(operationId!, cfg, imageFile))
        .then(() => watermarkApi.start(operationId!))
    },
    onSuccess: () => setStep('processing'),
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add('error', e.response?.data?.error ?? 'Erreur au lancement.')
    },
  })

  // Debounce : on attend 1000ms d'inactivite avant de declencher le preview
  const [debouncedValues, setDebouncedValues] = useState<FormValues>(liveValues)
  const [debouncedImage, setDebouncedImage] = useState<File | null>(null)
  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedValues(liveValues)
      setDebouncedImage(imageFile)
    }, 1000)
    return () => clearTimeout(id)
  }, [JSON.stringify(liveValues), imageFile]) // eslint-disable-line

  // Declenchement du preview uniquement sur les valeurs stabilisees
  const callPreview = useCallback(
    async (data: FormValues, img: File | null, pageNumber: number) => {
      if (!operationId) return
      if (data.watermark_type === 'image' && !img) return
      if (data.watermark_type === 'text' && !data.text_content?.trim()) return

      setPreviewLoading(true)
      try {
        const cfg: WatermarkConfigForm = {
          watermark_type: data.watermark_type,
          ...(data.watermark_type === 'text'
            ? {
                text_content: data.text_content,
                font_family: data.font_family,
                font_size: data.font_size,
                color: data.color,
              }
            : { image_scale: data.image_scale }),
          opacity: data.opacity,
          rotation: data.rotation,
          position: data.position,
        }
        const { blob, totalPages } = await watermarkApi.preview(
          operationId,
          cfg,
          img,
          pageNumber
        )
        setPreviewTotalPages(totalPages)
        const url = URL.createObjectURL(blob)
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev)
          return url
        })
      } catch {
        // preview errors are non-blocking
      } finally {
        setPreviewLoading(false)
      }
    },
    [operationId]
  )

  // Les changements de config sont temporises, le changement de page est immediat
  useEffect(() => {
    if (step === 'configure') {
      callPreview(debouncedValues, debouncedImage, previewPage)
    }
  }, [JSON.stringify(debouncedValues), debouncedImage, previewPage, step]) // eslint-disable-line

  useEffect(
    () => () => { if (previewUrl) URL.revokeObjectURL(previewUrl) },
    [] // eslint-disable-line
  )

  const handleRemove = useCallback(
    (id: string) => {
      const previous = localFiles
      setLocalFiles((prev) => prev.filter((f) => f.id !== id))
      if (!operationId) return
      // Suppression persistee cote serveur : sans cela, le fichier "retire"
      // reste stocke en base et serait quand meme inclus dans le
      // traitement au demarrage, qui travaille sur tous les InputFile
      // persistes et non sur la liste affichee cote frontend.
      watermarkApi.removeFile(operationId, id).catch((e) => {
        setLocalFiles(previous)
        const msg =
          e?.response?.data?.error ?? 'Erreur lors de la suppression.'
        toast.add('error', msg)
      })
    },
    [operationId, localFiles, toast]
  )

  const reset = useCallback(() => {
    setStep('upload')
    setOperationId(null)
    setLocalFiles([])
    setPreviewUrl(null)
    setPreviewPage(1)
    setPreviewTotalPages(1)
    setImageFile(null)
  }, [])

  const {
    downloading,
    handleDownload: downloadOperation,
    showAuthModal,
    closeAuthModal,
    handleAuthenticated,
    pendingOperationId,
    moduleKey,
  } = useDownloadWithAuth(watermarkApi.download, (id) => id, {
    moduleKey: 'watermark',
    filename: 'watermarked.pdf',
    onSuccess: () => {
      toast.add('success', 'Fichier telecharge avec succes.')
      reset()
    },
    onError: (msg) => toast.add('error', msg),
  })

  const handleDownload = useCallback(() => {
    if (!operationId) return
    downloadOperation(operationId)
  }, [operationId, downloadOperation])

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <PageHeader
        icon={Stamp}
        title="Filigrane PDF"
        description="Ajoutez un filigrane texte ou image sur vos documents."
      />

      {step === 'upload' && (
        <DropZone
          onFiles={(files) => uploadMutation.mutate(files)}
          disabled={uploadMutation.isPending}
          label="Deposez vos fichiers PDF ici"
          sublabel="ou cliquez pour selectionner"
        />
      )}

      {step === 'configure' && (
        <form onSubmit={handleSubmit((d) => startMutation.mutate(d))}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

            {/* Left: files + config */}
            <Card className="space-y-6">
              <StepToolbar
                info={`${localFiles.length} fichier${localFiles.length > 1 ? 's' : ''}`}
                onReset={reset}
              />

              <div>
                <SectionLabel>Fichiers importes</SectionLabel>
                <FileList
                  files={localFiles}
                  onChange={setLocalFiles}
                  onRemove={handleRemove}
                />
              </div>

              <div className="space-y-5 pt-2 border-t border-slate-100">
                <SectionLabel>Configuration du filigrane</SectionLabel>

                <Field label="Type de filigrane">
                  <Controller
                    control={control}
                    name="watermark_type"
                    render={({ field }) => (
                      <div className="flex gap-2">
                        {(['text', 'image'] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => field.onChange(t)}
                            className={[
                              'flex-1 py-2 rounded-lg border text-sm font-medium transition-colors',
                              field.value === t
                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                : 'border-slate-200 text-slate-600 hover:border-slate-300',
                            ].join(' ')}
                          >
                            {t === 'text' ? 'Texte' : 'Image'}
                          </button>
                        ))}
                      </div>
                    )}
                  />
                </Field>

                {watermarkType === 'text' ? (
                  <>
                    <Field label="Texte" error={errors.text_content?.message}>
                      <input
                        {...register('text_content')}
                        placeholder="CONFIDENTIEL"
                        className={inputClass}
                      />
                    </Field>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Police">
                        <select {...register('font_family')} className={inputClass}>
                          <option value="Helvetica">Helvetica</option>
                          <option value="Times-Roman">Times Roman</option>
                          <option value="Courier">Courier</option>
                        </select>
                      </Field>
                      <Field label="Taille" error={errors.font_size?.message}>
                        <input
                          type="number"
                          {...register('font_size')}
                          min={6}
                          max={200}
                          className={inputClass}
                        />
                      </Field>
                    </div>
                    <Field label="Couleur">
                      <input type="color" {...register('color')} className="h-9 w-full rounded-lg border border-slate-200 cursor-pointer" />
                    </Field>
                  </>
                ) : (
                  <>
                    <Field label="Image de filigrane (PNG ou JPEG)">
                      <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 cursor-pointer hover:border-slate-300 bg-white text-sm text-slate-600">
                        <Upload size={14} />
                        {imageFile ? imageFile.name : 'Choisir une image'}
                        <input
                          type="file"
                          accept=".png,.jpg,.jpeg"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0] ?? null
                            setImageFile(f)
                          }}
                        />
                      </label>
                    </Field>
                    <Field label="Echelle" error={errors.image_scale?.message}>
                      <input
                        type="range"
                        {...register('image_scale')}
                        min={0.05}
                        max={1}
                        step={0.05}
                        className="w-full"
                      />
                      <p className="text-xs text-slate-400 mt-1">
                        {Math.round((liveValues.image_scale ?? 0.3) * 100)}%
                      </p>
                    </Field>
                  </>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <Field label={`Opacite (${liveValues.opacity}%)`}>
                    <input
                      type="range"
                      {...register('opacity')}
                      min={0}
                      max={100}
                      step={5}
                      className="w-full"
                    />
                  </Field>
                  <Field label={`Rotation (${liveValues.rotation}deg)`}>
                    <input
                      type="range"
                      {...register('rotation')}
                      min={-180}
                      max={180}
                      step={5}
                      className="w-full"
                    />
                  </Field>
                </div>

                <Field label="Position">
                  <Controller
                    control={control}
                    name="position"
                    render={({ field }) => (
                      <div className="grid grid-cols-3 gap-2">
                        {POSITIONS.map((p) => (
                          <button
                            key={p.value}
                            type="button"
                            onClick={() => field.onChange(p.value)}
                            className={[
                              'py-1.5 rounded-lg border text-xs font-medium transition-colors',
                              field.value === p.value
                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                : 'border-slate-200 text-slate-600 hover:border-slate-300',
                            ].join(' ')}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    )}
                  />
                </Field>
              </div>

              <button
                type="submit"
                disabled={startMutation.isPending || localFiles.length === 0}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
              >
                {startMutation.isPending ? 'Lancement...' : 'Appliquer le filigrane'}
              </button>
            </Card>

            {/* Right: preview */}
            <Card className="space-y-3 h-fit">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  Apercu en direct
                </p>
                {previewTotalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                      disabled={previewPage <= 1}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <span className="text-xs text-slate-500 min-w-18 text-center">
                      Page {previewPage} / {previewTotalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewPage((p) =>
                          Math.min(previewTotalPages, p + 1)
                        )
                      }
                      disabled={previewPage >= previewTotalPages}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>
              <div className="bg-slate-50 rounded-xl border border-slate-200 aspect-[3/4] flex items-center justify-center overflow-hidden">
                {previewLoading && (
                  <Loader2 size={24} className="animate-spin text-slate-400" />
                )}
                {!previewLoading && previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Apercu du filigrane"
                    className="w-full h-full object-contain"
                  />
                )}
                {!previewLoading && !previewUrl && (
                  <p className="text-xs text-slate-400 text-center px-6">
                    L'apercu apparaitra ici apres avoir saisi vos parametres.
                  </p>
                )}
              </div>
            </Card>
          </div>
        </form>
      )}

      {step === 'processing' && (
        <ProgressBar label="Application du filigrane en cours..." />
      )}

      {step === 'result' && operationId && (
        <div className="space-y-6">
          <ResultBanner
            message="Filigrane applique"
            onReset={reset}
            resetLabel="Nouveau filigrane"
          />
          <PDFViewer
            url={watermarkApi.viewUrl(operationId)}
            onDownload={handleDownload}
            downloading={downloading}
          />
        </div>
      )}

      {showAuthModal && (
        <AuthModal
          onClose={closeAuthModal}
          onAuthenticated={handleAuthenticated}
          moduleKey={moduleKey}
          operationId={pendingOperationId}
        />
      )}
    </main>
  )
}
