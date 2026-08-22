'use client'

import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Lock, Unlock, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import DropZone from '../../components/DropZone'
import ProgressBar from '../../components/ProgressBar'
import PDFViewer from '../../components/PDFViewer'
import Card from '../../components/Card'
import PageHeader from '../../components/PageHeader'
import StepToolbar from '../../components/StepToolbar'
import ResultBanner from '../../components/ResultBanner'
import SectionLabel from '../../components/SectionLabel'
import AuthModal from '../../components/AuthModal'
import { protectApi } from '../../api/protect'
import { useDownloadWithAuth } from '../../hooks/useDownloadWithAuth'
import { useToastStore } from '../../store/toastStore'
import type { Operation, ProtectAction, EncryptionAlgorithm } from '../../types'

type Step = 'select-action' | 'upload' | 'configure' | 'processing' | 'result'

export default function Protect() {
  const toast = useToastStore()

  const [action, setAction] = useState<ProtectAction | null>(null)
  const [operationId, setOperationId] = useState<string | null>(null)
  const [fileCount, setFileCount] = useState(0)
  const [step, setStep] = useState<Step>('select-action')

  const [password, setPassword] = useState('')
  const [ownerPassword, setOwnerPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [algorithm, setAlgorithm] = useState<EncryptionAlgorithm>('aes_256')
  const [allowPrinting, setAllowPrinting] = useState(true)
  const [allowCopying, setAllowCopying] = useState(true)

  const { data: operation } = useQuery<Operation>({
    queryKey: ['protect', operationId],
    queryFn: () => protectApi.get(operationId!),
    enabled: !!operationId && (step === 'processing' || step === 'result'),
    refetchInterval: (query) => {
      const s = query.state.data?.status
      return s === 'success' || s === 'failed' ? false : 2000
    },
  })

  useEffect(() => {
    if (!operation) return
    if (operation.status === 'success' && step === 'processing') {
      setStep('result')
    }
    if (operation.status === 'failed') {
      toast.add('error', operation.error_message ?? 'Le traitement a echoue.')
      setStep('configure')
    }
  }, [operation?.status]) // eslint-disable-line

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => protectApi.create(files, action!),
    onSuccess: (op) => {
      setOperationId(op.id)
      setFileCount(op.input_files.length)
      setStep('configure')
    },
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add(
        'error',
        e.response?.data?.error ?? "Erreur lors de l'import."
      )
    },
  })

  const startMutation = useMutation({
    mutationFn: async () => {
      if (action === 'protect') {
        await protectApi.saveConfig(operationId!, {
          encryption_algorithm: algorithm,
          allow_printing: allowPrinting,
          allow_copying: allowCopying,
        })
      }
      return protectApi.start(
        operationId!,
        password,
        action === 'protect' ? ownerPassword || undefined : undefined
      )
    },
    onSuccess: () => setStep('processing'),
    onError: (e: { response?: { data?: { error?: string } } }) => {
      toast.add('error', e.response?.data?.error ?? 'Erreur au lancement.')
    },
  })

  const reset = useCallback(() => {
    setAction(null)
    setOperationId(null)
    setFileCount(0)
    setStep('select-action')
    setPassword('')
    setOwnerPassword('')
    setShowPassword(false)
    setAlgorithm('aes_256')
    setAllowPrinting(true)
    setAllowCopying(true)
  }, [])

  const {
    downloading,
    handleDownload: downloadOperation,
    showAuthModal,
    closeAuthModal,
    handleAuthenticated,
    pendingOperationId,
    moduleKey,
  } = useDownloadWithAuth(protectApi.download, (id) => id, {
    moduleKey: 'protect',
    filename: () =>
      action === 'protect'
        ? fileCount > 1
          ? 'protected.zip'
          : 'protected.pdf'
        : 'unlocked.pdf',
    downloadType: () =>
      action === 'protect' && fileCount > 1 ? 'archive' : 'single',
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

  const inputClass =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white'

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <PageHeader
        icon={Lock}
        title="Protection et deverrouillage PDF"
        description="Chiffrez un document par mot de passe ou supprimez la protection d'un document existant."
      />

      {step === 'select-action' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => {
              setAction('protect')
              setStep('upload')
            }}
            className="text-left bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-400 hover:shadow-md transition-all"
          >
            <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center mb-4">
              <Lock size={20} className="text-blue-600" />
            </div>
            <p className="text-sm font-semibold text-slate-900 mb-1">
              Proteger
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Chiffrez un ou plusieurs documents avec un mot de passe et
              limitez l'impression ou la copie.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setAction('unlock')
              setStep('upload')
            }}
            className="text-left bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-400 hover:shadow-md transition-all"
          >
            <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center mb-4">
              <Unlock size={20} className="text-blue-600" />
            </div>
            <p className="text-sm font-semibold text-slate-900 mb-1">
              Deverrouiller
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Supprimez la protection d'un document chiffre en fournissant
              son mot de passe.
            </p>
          </button>
        </div>
      )}

      {step === 'upload' && action && (
        <DropZone
          onFiles={(files) => uploadMutation.mutate(files)}
          multiple={action === 'protect'}
          disabled={uploadMutation.isPending}
          label={
            action === 'protect'
              ? 'Deposez vos fichiers PDF ici'
              : 'Deposez votre fichier PDF protege ici'
          }
          sublabel={
            action === 'protect'
              ? 'ou cliquez pour selectionner'
              : 'ou cliquez pour selectionner un fichier unique'
          }
        />
      )}

      {step === 'configure' && operationId && action && (
        <Card className="space-y-6">
          <StepToolbar
            info={`${fileCount} fichier${fileCount > 1 ? 's' : ''} - ${
              action === 'protect' ? 'proteger' : 'deverrouiller'
            }`}
            onReset={reset}
          />

          {action === 'protect' && (
            <>
              <div>
                <SectionLabel>Algorithme de chiffrement</SectionLabel>
                <div className="flex gap-2">
                  {(['aes_128', 'aes_256'] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAlgorithm(a)}
                      className={[
                        'flex-1 py-2 rounded-lg border text-sm font-medium transition-colors',
                        algorithm === a
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300',
                      ].join(' ')}
                    >
                      {a === 'aes_128' ? 'AES 128 bits' : 'AES 256 bits'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <SectionLabel>Autorisations</SectionLabel>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={allowPrinting}
                      onChange={(e) => setAllowPrinting(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Autoriser l'impression
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={allowCopying}
                      onChange={(e) => setAllowCopying(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Autoriser la copie de texte
                  </label>
                </div>
              </div>
            </>
          )}

          <div>
            <SectionLabel>
              {action === 'protect'
                ? 'Mot de passe'
                : 'Mot de passe du document'}
            </SectionLabel>
            <div className="space-y-3">
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={
                    action === 'protect' ? 'new-password' : 'current-password'
                  }
                  placeholder={
                    action === 'protect'
                      ? "Mot de passe d'ouverture"
                      : 'Mot de passe actuel'
                  }
                  className={inputClass + ' pr-10'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {action === 'protect' && (
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Mot de passe proprietaire (optionnel)"
                  className={inputClass}
                />
              )}
            </div>
            <p className="text-xs text-slate-400 mt-2">
              Ce mot de passe n'est jamais conserve sur nos serveurs : il est
              utilise une seule fois pour le traitement puis oublie.
            </p>
          </div>

          <button
            onClick={() => startMutation.mutate()}
            disabled={!password || startMutation.isPending}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
          >
            {startMutation.isPending
              ? 'Lancement...'
              : action === 'protect'
              ? 'Proteger le document'
              : 'Deverrouiller le document'}
          </button>
        </Card>
      )}

      {step === 'processing' && (
        <ProgressBar
          label={
            action === 'protect'
              ? 'Protection en cours...'
              : 'Deverrouillage en cours...'
          }
        />
      )}

      {step === 'result' && operationId && (
        <div className="space-y-6">
          <ResultBanner
            message={
              action === 'protect' ? 'Document protege' : 'Document deverrouille'
            }
            onReset={reset}
            resetLabel="Nouvelle operation"
          />

          {action === 'protect' ? (
            <Card className="flex flex-col items-center gap-4 py-10">
              <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center">
                <ShieldCheck size={22} className="text-green-600" />
              </div>
              <p className="text-sm text-slate-500 text-center px-6">
                {fileCount > 1
                  ? `Vos ${fileCount} documents sont maintenant chiffres. La previsualisation n'est pas disponible pour des fichiers proteges : telechargez l'archive ZIP pour les ouvrir avec le mot de passe defini.`
                  : "Votre document est maintenant chiffre. La previsualisation n'est pas disponible pour un fichier protege : telechargez-le pour l'ouvrir avec le mot de passe defini."}
              </p>
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors"
              >
                {downloading
                  ? 'Telechargement...'
                  : fileCount > 1
                  ? "Telecharger l'archive ZIP"
                  : 'Telecharger'}
              </button>
              {(!allowPrinting || !allowCopying) && (
                <p className="text-xs text-slate-400 text-center px-6 max-w-md">
                  Le mot de passe d'ouverture est une vraie protection
                  cryptographique. Les restrictions d'impression et de copie,
                  elles, ne sont respectees que par certains lecteurs PDF (par
                  exemple Apercu sur macOS) : les visionneuses integrees aux
                  navigateurs les ignorent generalement.
                </p>
              )}
            </Card>
          ) : (
            <PDFViewer
              url={protectApi.viewUrl(operationId)}
              onDownload={handleDownload}
              downloading={downloading}
            />
          )}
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
