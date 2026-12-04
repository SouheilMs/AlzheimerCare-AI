import { screen } from '@testing-library/react'
import { vi } from 'vitest'
import App from '../App'
import { mockUsers } from '../mocks/auth'
import { renderWithProviders } from './testUtils'

// 👇 AJOUT : fausses données pour le graphique et les jeux du patient
vi.mock('../hooks/useGameProgress', () => ({
  useGameProgress: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    data: {
      games: [
        {
          game_type: 'memory_pairs',
          sessions: 3,
          average_score: 80,
          best_score: 90,
          trend: 'improving',
          weekly: [{ week_start: '2026-11-02', average_score: 80, sessions: 3 }],
        },
      ],
      suggested_difficulty: { memory_pairs: 'easy' },
    },
  }),
}))

describe('Dashboard pages', () => {
  it('renders patient dashboard main sections', async () => {
    renderWithProviders(<App />, '/patient/dashboard', mockUsers.patient)

    expect(await screen.findByTestId('patient-chart')).toBeInTheDocument()
    expect(screen.getByTestId('patient-games')).toBeInTheDocument()
    expect(screen.getByTestId('patient-appointments')).toBeInTheDocument()
    expect(screen.getByTestId('patient-notifications')).toBeInTheDocument()
  })

  it('renders doctor dashboard main sections', async () => {
    renderWithProviders(<App />, '/doctor/dashboard', mockUsers.doctor)

    expect(await screen.findByTestId('doctor-stats')).toBeInTheDocument()
    expect(screen.getByTestId('doctor-patients')).toBeInTheDocument()
    expect(screen.getByTestId('doctor-alerts')).toBeInTheDocument()
    expect(screen.getByTestId('doctor-consultations')).toBeInTheDocument()
    expect(screen.getByTestId('doctor-reports')).toBeInTheDocument()
    expect(screen.getByTestId('doctor-prediction')).toBeInTheDocument()
  })
})