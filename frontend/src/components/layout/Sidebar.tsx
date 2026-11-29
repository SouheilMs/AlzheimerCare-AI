import { ChevronLeft, ChevronRight, Menu, Leaf, Brain } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { NavLink } from 'react-router-dom'
import type { UserRole } from '../../types'
import { Button } from '../ui'
import { cn } from '../ui/cn'

interface NavItem {
  label: string
  to: string
  icon: ReactNode
}

interface SidebarProps {
  role: UserRole
  navItems: NavItem[]
}

export const Sidebar = ({ role, navItems }: SidebarProps) => {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      <Button
        variant="secondary"
        className="fixed left-4 top-4 z-30 lg:hidden"
        onClick={() => setMobileOpen((current) => !current)}
        aria-label="Toggle navigation menu"
      >
        {mobileOpen ? <ChevronLeft size={16} /> : <Menu size={16} />}
      </Button>

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-20 flex w-[280px] flex-col border-r border-slate-100 bg-white px-4 py-6 shadow-sm transition-transform lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Logo avec icône Cerveau (comme sur la maquette) */}
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Brain size={24} />
          </div>
          <div>
            <p className="text-lg font-bold text-slate-800">AlzheimerCare AI</p>
            <p className="text-[11px] font-medium text-slate-500">
              {role === 'patient' ? "L'IA au service d'une mémoire plus sereine" : role === 'doctor' ? 'Avancer ensemble, pour des jours plus sereins' : 'Espace admin'}
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Primary navigation" className="flex-1 space-y-1.5">
          {navItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-300 hover:translate-x-1',
                  isActive 
                    ? 'bg-blue-50 text-blue-700 shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                )
              }
              onClick={() => setMobileOpen(false)}
            >
              <span className="transition-transform duration-300 group-hover:scale-110">
                {item.icon}
              </span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Encart décoratif en bas */}
        <div className="mt-auto rounded-2xl bg-[#f0fdfa] p-5 text-center relative overflow-hidden">
          <div className="absolute -right-4 -top-4 text-teal-100 opacity-50 animate-soft-bounce">
            <Leaf size={80} />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-bold text-teal-900 mb-2">
              {role === 'doctor' ? 'Une aide clinique intelligente au quotidien' : 'Ensemble pour une meilleure prise en charge'}
            </p>
            <p className="text-xs text-teal-700">Technologie • Humanité • Impact</p>
          </div>
        </div>
      </aside>
      
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          className="fixed inset-0 z-10 bg-slate-900/20 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
    </>
  )
}