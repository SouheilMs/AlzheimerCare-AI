import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, Video } from 'lucide-react'
import { useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { delayStyle } from '../doctor/mri/motion'
import '../doctor/mri/mri.css'
import './calendar.css'

const TZ = 'Africa/Tunis'

export interface CalendarItem {
  id: number
  starts_at: string
  ends_at: string
  title: string
  person: string // nom du patient (vue médecin) ou du médecin (vue patient)
  mode: 'in-person' | 'video'
  status?: string
  href?: string
  canCancel?: boolean
}

type Kind = 'live' | 'soon' | 'upcoming' | 'past' | 'cancelled'

const KIND: Record<Kind, { color: string; bg: string; label: string }> = {
  live: { color: '#15803d', bg: '#dcfce7', label: 'En cours' },
  soon: { color: '#b45309', bg: '#fef3c7', label: 'Bientôt' },
  upcoming: { color: '#2563eb', bg: '#dbeafe', label: 'À venir' },
  past: { color: '#64748b', bg: '#f1f5f9', label: 'Terminé' },
  cancelled: { color: '#e11d48', bg: '#ffe4e6', label: 'Annulé' },
}

const kindOf = (a: CalendarItem, now: number): Kind => {
  if (a.status === 'cancelled') return 'cancelled'
  const start = new Date(a.starts_at).getTime()
  const end = new Date(a.ends_at).getTime()
  if (a.status === 'completed' || now > end) return 'past'
  if (now >= start) return 'live'
  if (start - now <= 15 * 60_000) return 'soon'
  return 'upcoming'
}

const dayKey = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso))
const time = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(iso))
const longDate = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ }).format(new Date(iso))
const longKey = (key: string) =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    new Date(`${key}T12:00:00Z`),
  )

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

interface Props {
  items: CalendarItem[]
  personLabel: string // « Patient » ou « Médecin »
  renderActions?: (item: CalendarItem) => ReactNode
}

export const AppointmentCalendar = ({ items, personLabel, renderActions }: Props) => {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const todayKey = dayKey(new Date(now).toISOString())
  const [cursor, setCursor] = useState(() => {
    const [y, m] = todayKey.split('-').map(Number)
    return { y, m: m - 1 }
  })
  const [dir, setDir] = useState<'next' | 'prev'>('next')
  const [selectedKey, setSelectedKey] = useState(todayKey)
  const [tip, setTip] = useState<{ item: CalendarItem; x: number; y: number; below: boolean } | null>(null)

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarItem[]>()
    for (const a of items) {
      const key = dayKey(a.starts_at)
      map.set(key, [...(map.get(key) ?? []), a])
    }
    for (const list of map.values()) list.sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    return map
  }, [items])

  const cells = useMemo(() => {
    const lead = (new Date(Date.UTC(cursor.y, cursor.m, 1)).getUTCDay() + 6) % 7
    const daysInMonth = new Date(Date.UTC(cursor.y, cursor.m + 1, 0)).getUTCDate()
    const total = Math.ceil((lead + daysInMonth) / 7) * 7
    return Array.from({ length: total }, (_, i) => {
      const d = new Date(Date.UTC(cursor.y, cursor.m, 1 - lead + i))
      return { key: d.toISOString().slice(0, 10), day: d.getUTCDate(), inMonth: d.getUTCMonth() === cursor.m }
    })
  }, [cursor])

  const monthLabel = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(cursor.y, cursor.m, 1)),
  )

  const move = (delta: number) => {
    setDir(delta > 0 ? 'next' : 'prev')
    setCursor((c) => {
      const d = new Date(Date.UTC(c.y, c.m + delta, 1))
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() }
    })
    setTip(null)
  }

  const goToday = () => {
    const [y, m] = todayKey.split('-').map(Number)
    setDir(y * 12 + m - 1 >= cursor.y * 12 + cursor.m ? 'next' : 'prev')
    setCursor({ y, m: m - 1 })
    setSelectedKey(todayKey)
  }

  const showTip = (e: MouseEvent<HTMLElement>, item: CalendarItem) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = Math.min(Math.max(r.left + r.width / 2, 140), window.innerWidth - 140)
    const below = r.top < 200
    setTip({ item, x, y: below ? r.bottom : r.top, below })
  }

  const liveItem = items.find((a) => kindOf(a, now) === 'live')
  const dayItems = byDay.get(selectedKey) ?? []

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      {/* ───────── Calendrier ───────── */}
      <section className="mri-fade-up overflow-hidden rounded-lg border bg-surface shadow-soft">
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
          style={{ background: 'linear-gradient(90deg, #eff6ff 0%, transparent 75%)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full text-white"
              style={{ background: 'linear-gradient(135deg, #60a5fa, #2563eb)' }}
            >
              <CalendarDays size={20} />
            </div>
            <h2 className="text-lg font-semibold capitalize text-text">{monthLabel}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToday}
              className="rounded-full border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted transition hover:-translate-y-0.5 hover:text-brand-blue"
            >
              Aujourd’hui
            </button>
            <button
              type="button"
              aria-label="Mois précédent"
              onClick={() => move(-1)}
              className="rounded-full border bg-surface p-1.5 text-text-muted transition hover:-translate-x-0.5 hover:text-brand-blue"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="Mois suivant"
              onClick={() => move(1)}
              className="rounded-full border bg-surface p-1.5 text-text-muted transition hover:translate-x-0.5 hover:text-brand-blue"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="p-4">
          {liveItem && (
            <div
              className="mri-fade-up mb-3 flex items-center gap-3 rounded-md px-4 py-2.5 text-sm"
              style={{ backgroundColor: '#dcfce7', borderLeft: '4px solid #16a34a', color: '#15803d' }}
            >
              <span className="cal-dot h-2.5 w-2.5 rounded-full" style={{ backgroundColor: '#16a34a' }} />
              <span className="font-semibold">Consultation en cours</span>
              <span className="truncate">
                {liveItem.person} · {time(liveItem.starts_at)} → {time(liveItem.ends_at)}
              </span>
            </div>
          )}

          <div className="mb-1 grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((d) => (
              <p key={d} className="py-1 text-center text-xs font-semibold uppercase tracking-wide text-text-soft">
                {d}
              </p>
            ))}
          </div>

          <div key={`${cursor.y}-${cursor.m}`} className={`grid grid-cols-7 gap-1.5 ${dir === 'next' ? 'cal-next' : 'cal-prev'}`}>
            {cells.map((cell, index) => {
              const list = byDay.get(cell.key) ?? []
              const isToday = cell.key === todayKey
              const isSelected = cell.key === selectedKey
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedKey(cell.key)}
                  className={`flex min-h-[92px] flex-col gap-1 rounded-lg border p-1.5 text-left transition hover:-translate-y-0.5 hover:shadow-soft ${
                    isSelected ? 'border-brand-blue bg-brand-blue-soft' : 'bg-surface'
                  } ${isToday ? 'cal-today' : ''} ${cell.inMonth ? '' : 'opacity-40'}`}
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday ? 'text-white' : 'text-text'
                    }`}
                    style={isToday ? { background: 'linear-gradient(135deg, #60a5fa, #2563eb)' } : undefined}
                  >
                    {cell.day}
                  </span>

                  {list.slice(0, 2).map((a, ci) => {
                    const k = kindOf(a, now)
                    const st = KIND[k]
                    return (
                      <span
                        key={a.id}
                        onMouseEnter={(e) => showTip(e, a)}
                        onMouseLeave={() => setTip(null)}
                        className={`cal-chip block truncate rounded px-1.5 py-0.5 text-[11px] font-medium ${
                          k === 'live' ? 'cal-live' : ''
                        } ${k === 'cancelled' ? 'line-through' : ''}`}
                        style={{
                          ...delayStyle(Math.min(index, 20) * 15 + ci * 60),
                          backgroundColor: st.bg,
                          color: st.color,
                          borderLeft: `3px solid ${st.color}`,
                        }}
                      >
                        {time(a.starts_at)} {a.person}
                      </span>
                    )
                  })}

                  {list.length > 2 && <span className="px-1 text-[10px] font-medium text-text-soft">+{list.length - 2} autres</span>}
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
            {(Object.keys(KIND) as Kind[]).map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: KIND[k].color }} />
                {KIND[k].label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── Agenda du jour ───────── */}
      <section className="mri-fade-up self-start overflow-hidden rounded-lg border bg-surface shadow-soft" style={delayStyle(120)}>
        <div className="border-b px-5 py-4" style={{ background: 'linear-gradient(90deg, #eff6ff 0%, transparent 75%)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide text-text-soft">Agenda du jour</p>
          <h3 className="text-base font-semibold capitalize text-text">{longKey(selectedKey)}</h3>
        </div>

        <div className="space-y-2 p-4">
          {dayItems.length === 0 && (
            <div className="mri-fade-up flex flex-col items-center gap-2 py-8 text-center text-sm text-text-muted">
              <CalendarDays size={28} className="text-text-soft" />
              Aucun rendez-vous ce jour-là.
            </div>
          )}

          {dayItems.map((a, i) => {
            const k = kindOf(a, now)
            const st = KIND[k]
            const minutes = Math.max(0, Math.round((new Date(a.starts_at).getTime() - now) / 60_000))
            return (
              <div
                key={a.id}
                className={`mri-fade-up rounded-md border p-3 text-sm ${k === 'live' ? 'cal-live' : ''}`}
                style={{
                  ...delayStyle(i * 80),
                  backgroundColor: st.bg,
                  borderLeft: `4px solid ${st.color}`,
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-bold tabular-nums" style={{ color: st.color }}>
                      <Clock3 size={14} />
                      {time(a.starts_at)} → {time(a.ends_at)}
                    </p>
                    <p className="mt-1 truncate font-semibold text-text">{a.person}</p>
                    <p className="truncate text-xs text-text-muted">{a.title}</p>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold text-white"
                    style={{ backgroundColor: st.color }}
                  >
                    {st.label}
                  </span>
                </div>

                <p className="mt-2 flex items-center gap-1.5 text-xs text-text-muted">
                  {a.mode === 'video' ? <Video size={12} /> : <MapPin size={12} />}
                  {a.mode === 'video' ? 'Visio' : 'Au cabinet'}
                  {k === 'soon' && <span className="font-semibold">· commence dans {minutes} min</span>}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {renderActions?.(a)}
                  {a.href && (
                    <Link to={a.href} className="text-xs font-semibold text-brand-blue hover:underline">
                      Voir le dossier →
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ───────── Bulle de survol ───────── */}
      {tip && (
        <div
          className="pointer-events-none fixed z-50"
          style={{
            left: tip.x,
            top: tip.y,
            transform: tip.below ? 'translate(-50%, 8px)' : 'translate(-50%, calc(-100% - 8px))',
          }}
        >
          {(() => {
            const k = kindOf(tip.item, now)
            const st = KIND[k]
            return (
              <div className="cal-tip w-64 rounded-lg border bg-surface p-3 text-sm shadow-soft" style={{ borderTop: `3px solid ${st.color}` }}>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-text-soft">{personLabel}</span>
                  <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: st.bg, color: st.color }}>
                    {st.label}
                  </span>
                </div>
                <p className="truncate font-semibold text-text">{tip.item.person}</p>
                <p className="mt-1 text-xs capitalize text-text-muted">{longDate(tip.item.starts_at)}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold tabular-nums text-text">
                  <Clock3 size={12} />
                  {time(tip.item.starts_at)} → {time(tip.item.ends_at)}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text-muted">
                  {tip.item.mode === 'video' ? <Video size={12} /> : <MapPin size={12} />}
                  {tip.item.mode === 'video' ? 'Visio' : 'Au cabinet'}
                </p>
                {k === 'live' && (
                  <p className="mt-2 rounded px-2 py-1 text-xs font-semibold" style={{ backgroundColor: '#dcfce7', color: '#15803d' }}>
                    ● Consultation en cours maintenant
                  </p>
                )}
              </div>
            )
          })()}
        </div>
      )}
    </div>
  )
}