import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface PageHeroProps {
  icon: LucideIcon
  title: string
  subtitle?: string
  right?: ReactNode
}

export const PageHero = ({ icon: Icon, title, subtitle, right }: PageHeroProps) => (
  <section className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-blue-50/80 via-white to-teal-50/50 p-6 md:p-8 shadow-sm border border-slate-100 animate-in fade-in slide-in-from-top-4 duration-500">
    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="flex items-center gap-5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1fa2a6] text-white shadow-md">
          <Icon size={28} />
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
    
    {/* Formes décoratives de fond */}
    <div className="absolute top-0 right-0 -mr-8 -mt-8 h-32 w-32 rounded-full bg-blue-100 opacity-60 blur-2xl pointer-events-none"></div>
    <div className="absolute bottom-0 right-1/4 h-24 w-24 rounded-full bg-teal-100 opacity-60 blur-xl pointer-events-none"></div>
  </section>
)