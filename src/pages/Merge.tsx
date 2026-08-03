import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { RotateCcw } from 'lucide-react'
import DropZone from '../components/DropZone'
import FileList from '../components/FileList'
import ProgressBar from '../components/ProgressBar'
import PDFViewer from '../components/PDFViewer'
import { mergeApi } from '../api/merge'
import { triggerBlobDownload } from '../utils/download'
import { useToastStore } from '../store/toastStore'
import type { Operation, InputFile } from '../types'

type Step = 'upload' | 'configure' | 'processing' | 'result'

export default function Merge() {
  const toast = useToastStore()

  const [operationId, setOperationId] = useState<string | null>(null)
  const [localFiles, setLocalFiles] = useState<InputFile[]>([])
  const [step, setStep] = useState<Step>('upload')
  const [downloading, setDownloading] = useState(false)

  const { data: operation } = useQuery<Operation>({
    queryKey: ['merge', operationId],
    queryFn: () => mergeApi.get(operationId!),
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
    mutationFn: (files: File[]) => mergeApi.create(files),
    onSuccess: (op) => {
      setOperationId(op.id)
      setLocalFiles([...op.input_files])
      setStep('configure')
    },
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add('error', e.response?.data?.error ?? 'Erreur lors de l\'import.')
    },
  })

  const startMutation = useMutation({
    mutationFn: () => {
      const order = localFiles.map((f, i) => ({ id: f.id, order_index: i }))
      return mergeApi
        .updateOrder(operationId!, order)
        .then(() => mergeApi.start(operationId!))
    },
    onSuccess: () => setStep('processing'),
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add('error', e.response?.data?.error ?? 'Erreur au lancement.')
    },
  })

  const handleFiles = useCallback(
    (files: File[]) => uploadMutation.mutate(files),
    [uploadMutation]
  )

  const addFilesMutation = useMutation({
    // On persiste d'abord l'ordre affiche, sinon le reordonnancement local
    // serait ecrase par l'ordre stocke en base au retour de l'ajout.
    mutationFn: (files: File[]) => {
      const order = localFiles.map((f, i) => ({ id: f.id, order_index: i }))
      return mergeApi
        .updateOrder(operationId!, order)
        .then(() => mergeApi.addFiles(operationId!, files))
    },
    onSuccess: (op) => setLocalFiles([...op.input_files]),
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add('error', e.response?.data?.error ?? "Erreur lors de l'ajout.")
    },
  })

  const handleAddMore = useCallback(
    (files: File[]) => {
      if (!operationId) return
      addFilesMutation.mutate(files)
    },
    [operationId, addFilesMutation]
  )

  const handleRemove = useCallback(
    (id: string) => setLocalFiles((prev) => prev.filter((f) => f.id !== id)),
    []
  )

  const handleDownload = useCallback(async () => {
    if (!operationId) return
    setDownloading(true)
    try {
      const blob = await mergeApi.download(operationId)
      await triggerBlobDownload(blob, 'merged.pdf')
      toast.add('success', 'Fichier telecharge avec succes.')
      setStep('upload')
      setOperationId(null)
      setLocalFiles([])
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : 'Erreur lors du telechargement.'
      toast.add('error', msg)
    } finally {
      setDownloading(false)
    }
  }, [operationId, toast])

  const reset = () => {
    setStep('upload')
    setOperationId(null)
    setLocalFiles([])
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-slate-900 mb-1">
          Fusion de PDFs
        </h1>
        <p className="text-sm text-slate-500">
          Importez vos fichiers, ordonnez-les et generez un document unique.
        </p>
      </div>

      {step === 'upload' && (
        <DropZone
          onFiles={handleFiles}
          disabled={uploadMutation.isPending}
          label="Deposez vos fichiers PDF ici"
          sublabel="ou cliquez pour selectionner - 20 fichiers max, 200 Mo total"
        />
      )}

      {(step === 'configure' || step === 'processing') && (
        <div className="space-y-6">
          {step === 'configure' && (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-600">
                  {localFiles.length} fichier{localFiles.length > 1 ? 's' : ''} - reordonnez par glisser-deposer
                </p>
                <button
                  onClick={reset}
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-700"
                >
                  <RotateCcw size={12} />
                  Recommencer
                </button>
              </div>

              <FileList
                files={localFiles}
                onChange={setLocalFiles}
                onRemove={handleRemove}
              />

              <DropZone
                onFiles={handleAddMore}
                disabled={addFilesMutation.isPending}
                label="Ajouter d'autres fichiers"
                sublabel="glisser-deposer ou cliquer"
              />

              <button
                onClick={() => startMutation.mutate()}
                disabled={localFiles.length < 2 || startMutation.isPending}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
              >
                {startMutation.isPending ? 'Lancement...' : 'Fusionner'}
              </button>
            </>
          )}

          {step === 'processing' && (
            <ProgressBar label="Fusion en cours..." />
          )}
        </div>
      )}

      {step === 'result' && operationId && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-green-700 bg-green-50 px-3 py-1.5 rounded-full border border-green-200">
              Fusion terminee
            </p>
            <button
              onClick={reset}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-700"
            >
              <RotateCcw size={12} />
              Nouvelle fusion
            </button>
          </div>

          <PDFViewer
            url={mergeApi.viewUrl(operationId)}
            onDownload={handleDownload}
            downloading={downloading}
          />
        </div>
      )}
    </main>
  )
}
