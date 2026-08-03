import { Link } from 'react-router-dom'
import { FileStack, Stamp, ShieldCheck } from 'lucide-react'

export default function Home() {
  return (
    <main className="max-w-5xl mx-auto px-4 py-16">
      <div className="text-center mb-14">
        <h1 className="text-4xl font-semibold text-slate-900 tracking-tight mb-3">
          PDFly
        </h1>
        <p className="text-lg text-slate-500 max-w-xl mx-auto">
          Fusionnez et filigranez vos documents PDF directement dans votre
          navigateur, sans compte, sans conservation de fichiers.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-14">
        <Link
          to="/merge"
          className="group bg-white rounded-2xl border border-slate-200 p-8 hover:border-blue-400 hover:shadow-md transition-all"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-5 group-hover:bg-blue-100 transition-colors">
            <FileStack size={22} className="text-blue-600" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 mb-2">
            Fusion PDF
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            Importez plusieurs fichiers PDF, reordonnez-les par glisser-deposer
            et obtenez un document unique.
          </p>
          <span className="inline-block mt-5 text-sm font-medium text-blue-600 group-hover:underline">
            Commencer la fusion
          </span>
        </Link>

        <Link
          to="/watermark"
          className="group bg-white rounded-2xl border border-slate-200 p-8 hover:border-blue-400 hover:shadow-md transition-all"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-5 group-hover:bg-blue-100 transition-colors">
            <Stamp size={22} className="text-blue-600" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 mb-2">
            Filigrane PDF
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            Ajoutez un filigrane texte ou image sur vos documents, avec
            controle de la position, de l'opacite et de la rotation.
          </p>
          <span className="inline-block mt-5 text-sm font-medium text-blue-600 group-hover:underline">
            Ajouter un filigrane
          </span>
        </Link>
      </div>

      <div className="flex items-start gap-3 bg-slate-50 rounded-xl border border-slate-200 px-6 py-4 max-w-xl mx-auto">
        <ShieldCheck size={18} className="text-slate-400 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-500 leading-relaxed">
          Vos fichiers sont traites sur notre serveur et supprimes
          immediatement apres telechargement. Aucun document n'est conserve
          au-dela de 30 minutes.
        </p>
      </div>
    </main>
  )
}
