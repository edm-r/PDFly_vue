'use client'

import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { FileStack } from 'lucide-react'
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
import { mergeApi } from '../../api/merge'
import { useDownloadWithAuth } from '../../hooks/useDownloadWithAuth'
import { useToastStore } from '../../store/toastStore'
import type { Operation, InputFile, TargetFormat } from '../../types'

const TARGET_FORMATS: { value: TargetFormat; label: string }[] = [
  { value: 'a4', label: 'A4' },
  { value: 'letter', label: 'Lettre US' },
  { value: 'first_page', label: '1ere page du 1er document' },
]

type Step = 'upload' | 'configure' | 'processing' | 'result'

export default function Merge() {
  const toast = useToastStore()

  const [operationId, setOperationId] = useState<string | null>(null)
  const [localFiles, setLocalFiles] = useState<InputFile[]>([])
  const [step, setStep] = useState<Step>('upload')
  const [normalizePageSize, setNormalizePageSize] = useState(false)
  const [targetFormat, setTargetFormat] = useState<TargetFormat>('a4')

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
        .then(() =>
          mergeApi.saveConfig(operationId!, {
            normalize_page_size: normalizePageSize,
            target_format: targetFormat,
          })
        )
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
    (id: string) => {
      const previous = localFiles
      setLocalFiles((prev) => prev.filter((f) => f.id !== id))
      if (!operationId) return
      // Suppression persistee cote serveur : sans cela, le fichier
      // "retire" reste stocke en base et reapparaitrait a l'ajout
      // d'un nouveau fichier ou a toute autre resynchronisation.
      mergeApi.removeFile(operationId, id).catch((e) => {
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
    setNormalizePageSize(false)
    setTargetFormat('a4')
  }, [])

  const {
    downloading,
    handleDownload: downloadOperation,
    showAuthModal,
    closeAuthModal,
    handleAuthenticated,
    pendingOperationId,
    moduleKey,
  } = useDownloadWithAuth(mergeApi.download, (id) => id, {
    moduleKey: 'merge',
    filename: 'merged.pdf',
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
    <main className="max-w-2xl mx-auto px-4 py-10">
      <PageHeader
        icon={FileStack}
        title="Fusion de PDFs"
        description="Importez vos fichiers, ordonnez-les et generez un document unique."
      />

      {step === 'upload' && (
        <DropZone
          onFiles={handleFiles}
          disabled={uploadMutation.isPending}
          label="Deposez vos fichiers PDF ici"
          sublabel="ou cliquez pour selectionner - 20 fichiers max, 200 Mo total"
        />
      )}

      {step === 'configure' && (
        <Card className="space-y-6">
          <StepToolbar
            info={`${localFiles.length} fichier${localFiles.length > 1 ? 's' : ''} - reordonnez par glisser-deposer`}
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

          <DropZone
            onFiles={handleAddMore}
            disabled={addFilesMutation.isPending}
            label="Ajouter d'autres fichiers"
            sublabel="glisser-deposer ou cliquer"
          />

          <div>
            <SectionLabel>Mise en page</SectionLabel>
            <label className="flex items-center gap-2 text-sm text-slate-700 mb-3">
              <input
                type="checkbox"
                checked={normalizePageSize}
                onChange={(e) => setNormalizePageSize(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Uniformiser la taille des pages
            </label>
            {normalizePageSize && (
              <div className="flex flex-wrap gap-2">
                {TARGET_FORMATS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setTargetFormat(f.value)}
                    className={[
                      'flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-colors',
                      targetFormat === f.value
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300',
                    ].join(' ')}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
            <p className="text-xs text-slate-400 mt-2">
              Les pages sont mises a l'echelle sans deformation puis
              centrees ; des marges blanches completent si necessaire.
            </p>
          </div>

          <button
            onClick={() => startMutation.mutate()}
            disabled={localFiles.length < 2 || startMutation.isPending}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
          >
            {startMutation.isPending ? 'Lancement...' : 'Fusionner'}
          </button>
        </Card>
      )}

      {step === 'processing' && <ProgressBar label="Fusion en cours..." />}

      {step === 'result' && operationId && (
        <div className="space-y-6">
          <ResultBanner
            message="Fusion terminee"
            onReset={reset}
            resetLabel="Nouvelle fusion"
          />

          <PDFViewer
            url={mergeApi.viewUrl(operationId)}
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
