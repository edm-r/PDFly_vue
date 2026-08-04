export default function SectionLabel({ children }: { children: string }) {
  return (
    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">
      {children}
    </p>
  )
}
