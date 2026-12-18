import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '../../app/ThemeProvider'
import { LandingPage } from './LandingPage'

function renderLanding() {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <LandingPage />
      </ThemeProvider>
    </MemoryRouter>,
  )
}

describe('LandingPage', () => {
  it('renders the hero CTAs and switches between sample MQL presets without network calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const user = userEvent.setup()

    try {
      renderLanding()

      expect(screen.getByRole('heading', { level: 1, name: 'A playlist is a query.' })).toBeInTheDocument()
      expect(screen.getAllByRole('link', { name: 'Get started' })[0]).toHaveAttribute('href', '/register')
      expect(screen.getAllByRole('link', { name: 'Sign in' })[0]).toHaveAttribute('href', '/login')

      const grungeButton = screen.getByRole('button', { name: '90s grunge' })
      const albumsButton = screen.getByRole('button', { name: 'Top alt-rock albums' })

      expect(grungeButton).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByText('Black Hole Sun')).toBeInTheDocument()

      await user.click(albumsButton)

      expect(albumsButton).toHaveAttribute('aria-pressed', 'true')
      expect(grungeButton).toHaveAttribute('aria-pressed', 'false')
      expect(screen.getByText('Siamese Dream')).toBeInTheDocument()
      expect(screen.queryByText('Black Hole Sun')).not.toBeInTheDocument()
      expect(fetchSpy).not.toHaveBeenCalled()
    } finally {
      fetchSpy.mockRestore()
    }
  })
})
