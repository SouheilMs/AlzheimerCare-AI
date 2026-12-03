import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider, useAuth } from '../contexts/AuthContext'
import { keycloak } from '../auth/keycloak'
import { LoginPage } from '../pages/LoginPage'

vi.mock('../auth/keycloak', () => ({
  keycloak: {
    init: vi.fn().mockResolvedValue(false),
    login: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn().mockResolvedValue(undefined),
    updateToken: vi.fn().mockResolvedValue(true),
    onTokenExpired: undefined,
    token: undefined,
    tokenParsed: undefined,
  },
}))

const LogoutButton = () => {
  const { logout } = useAuth()
  return <button onClick={() => void logout()}>Logout</button>
}

describe('logout flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('redirects to login with a flag after logging out of Keycloak', async () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LogoutButton />
        </MemoryRouter>
      </AuthProvider>,
    )

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Logout' }))

    await waitFor(() => {
      expect(keycloak.logout).toHaveBeenCalledWith({
        redirectUri: expect.stringMatching(/\/login\?loggedOut=true$/),
      })
    })
  })

  it('does not automatically log in after returning from logout', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login?loggedOut=true']}>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>,
    )

    expect(await screen.findByRole('status')).toHaveTextContent('Vous êtes déconnecté.')
    expect(keycloak.login).not.toHaveBeenCalled()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /se connecter/i }))
    await waitFor(() => expect(keycloak.login).toHaveBeenCalled())
  })
})
