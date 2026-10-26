import { Link } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo'
import {
  FileStack,
  Stamp,
  Gauge,
  Scissors,
  RotateCw,
  Lock,
  FileSearch,
  Tags,
  ShieldCheck,
} from 'lucide-react'

const MODULES = [
  {
    to: '/merge',
    icon: FileStack,
    title: 'Fusion PDF',
    description:
      "Importez plusieurs fichiers PDF, reordonnez-les par glisser-deposer et obtenez un document unique.",
    cta: 'Commencer la fusion',
  },
  {
    to: '/watermark',
    icon: Stamp,
    title: 'Filigrane PDF',
    description:
      "Ajoutez un filigrane texte ou image sur vos documents, avec controle de la position, de l'opacite et de la rotation.",
    cta: 'Ajouter un filigrane',
  },
  {
    to: '/compress',
    icon: Gauge,
    title: 'Compression PDF',
    description:
      'Reduisez la taille de vos fichiers PDF selon le niveau de compression choisi.',
    cta: 'Compresser un fichier',
  },
  {
    to: '/split',
    icon: Scissors,
    title: 'Decoupage PDF',
    description:
      'Decoupez un document en plusieurs fichiers par plages, par nombre de pages ou par selection.',
    cta: 'Decouper un document',
  },
  {
    to: '/rotate',
    icon: RotateCw,
    title: 'Rotation PDF',
    description:
      "Faites pivoter tout ou partie des pages d'un document, avec apercu immediat de l'orientation.",
    cta: 'Faire pivoter un document',
  },
  {
    to: '/protect',
    icon: Lock,
    title: 'Protection PDF',
    description:
      'Chiffrez un document par mot de passe avec restrictions, ou supprimez la protection d\'un document existant.',
    cta: 'Proteger ou deverrouiller',
  },
  {
    to: '/extract',
    icon: FileSearch,
    title: 'Extraction de contenu et OCR',
    description:
      'Extrayez le texte, les images, ou transformez un scan en PDF recherchable grace a la reconnaissance optique de caracteres.',
    cta: 'Extraire du contenu',
  },
  {
    to: '/metadata',
    icon: Tags,
    title: 'Metadonnees PDF',
    description:
      "Consultez, modifiez ou supprimez le titre, l'auteur et les autres metadonnees d'un document.",
    cta: 'Gerer les metadonnees',
  },
]

export default function Home() {
  return (
    <main className="max-w-5xl mx-auto px-4 py-16">
      <div className="text-center mb-14">
        <h1 className="mb-5">
          <BrandLogo className="mx-auto h-14 w-[180px] sm:h-16 sm:w-[206px]" />
        </h1>
        <p className="text-lg text-slate-500 max-w-xl mx-auto">
          Manipulez vos documents PDF directement dans votre navigateur, sans
          compte, sans conservation de fichiers.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-14">
        {MODULES.map(({ to, icon: Icon, title, description, cta }) => (
          <Link
            key={to}
            to={to}
            className="group bg-white rounded-2xl border border-slate-200 p-8 hover:border-blue-400 hover:shadow-md transition-all"
          >
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-5 group-hover:bg-blue-100 transition-colors">
              <Icon size={22} className="text-blue-600" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">
              {title}
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              {description}
            </p>
            <span className="inline-block mt-5 text-sm font-medium text-blue-600 group-hover:underline">
              {cta}
            </span>
          </Link>
        ))}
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
