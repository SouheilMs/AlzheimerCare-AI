import { CalendarCheck, CalendarPlus, Video } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookingDialog } from '../../components/appointments/BookingDialog'
import { JoinConsultationButton } from '../../components/appointments/JoinConsultationButton'
import { delayStyle } from '../../components/doctor/mri/motion'
import '../../components/doctor/mri/mri.css'
import { AppShell } from '../../components/layout/AppShell'
import { Badge, Button, Card, EmptyState, Skeleton, WidgetError } from '../../components/ui'
import { PageHero } from '../../components/ui/PageHero'
import { useMyAppointments } from '../../hooks/useAppointments'
import { AppointmentCalendar, type CalendarItem } from '../../components/appointments/AppointmentCalendar'
const when = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Tunis',
  }).format(new Date(iso))

export const PatientAppointments = () => {
  const [params, setParams] = useSearchParams()
  // La notification « rendez-vous recommandé » ouvre directement le calendrier (?book=1)
  const [open, setOpen] = useState(params.get('book') === '1')
  const { data = [], isLoading, isError, error, refetch } = useMyAppointments()
  const calendarItems: CalendarItem[] = data.map((a) => ({
    id: a.id,
    starts_at: a.starts_at,
    ends_at: a.ends_at,
    title: a.title,
    person: a.doctor_email,
    mode: a.mode,
    status: a.status,
  }))
  const close = () => {
    setOpen(false)
    if (params.has('book') || params.has('scan')) {
      const next = new URLSearchParams(params)
      next.delete('book')
      next.delete('scan')
      setParams(next, { replace: true })
    }
  }

  return (
    <AppShell>
      <PageHero
        icon={CalendarCheck}
        title="Mes rendez-vous"
        subtitle="Vos consultations à venir avec votre médecin."
        right={
          <Button onClick={() => setOpen(true)}>
            <CalendarPlus size={16} className="mr-2 inline" />
            Prendre rendez-vous
          </Button>
        }
      />

      {isError && <WidgetError message={error.message} onRetry={() => void refetch()} />}
      {isLoading && <Skeleton className="h-32 w-full" />}
      {!isLoading && !isError && (
        <AppointmentCalendar
          items={calendarItems}
          personLabel="Médecin"
          renderActions={(a) => (
            <JoinConsultationButton
              appointmentId={a.id}
              mode={a.mode}
              startsAt={a.starts_at}
              endsAt={a.ends_at}
              status={a.status}
            />
          )}
        />
      )}

      {open && <BookingDialog onClose={close} />}
    </AppShell>
  )
}