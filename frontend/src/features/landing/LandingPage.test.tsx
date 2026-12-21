import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '../../app/ThemeProvider'
import { parseMql } from '../../mql/parse'
import { LandingPage } from './LandingPage'
import { SAMPLE_GENRES, SAMPLE_TRACKS, matchTracks, ruleFor, toMql } from './sampleCatalog'

function renderLanding() {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <LandingPage />
      </ThemeProvider>
    </MemoryRouter>,
  )
}

const demo = () => within(screen.getByRole('region', { name: 'Try a rule' }))

describe('LandingPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('leads to registration and sign-in', () => {
    renderLanding()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('A playlist is a query.')
    for (const link of screen.getAllByRole('link', { name: 'Create account' })) {
      expect(link).toHaveAttribute('href', '/register')
    }
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login')
  })

  it('updates the query and the playlist together, without the network', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const user = userEvent.setup()
    renderLanding()

    expect(demo().getByRole('status')).toHaveTextContent('4 tracks')
    expect(demo().queryByText('Heart-Shaped Box')).not.toBeInTheDocument()

    await user.selectOptions(demo().getByLabelText('Leave out'), 'Nobody')
    expect(demo().getByRole('status')).toHaveTextContent('6 tracks')
    expect(demo().getByText('Heart-Shaped Box')).toBeInTheDocument()

    await user.selectOptions(demo().getByLabelText('From year'), '1994')
    expect(demo().getByRole('status')).toHaveTextContent('1 track')

    await user.click(demo().getByRole('radio', { name: 'Trip hop' }))
    expect(demo().getByText('Teardrop')).toBeInTheDocument()
    expect(demo().getByLabelText('From year')).toHaveValue('1991')

    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('says so when nothing matches', async () => {
    const user = userEvent.setup()
    renderLanding()

    await user.selectOptions(demo().getByLabelText('Leave out'), 'Soundgarden')
    await user.selectOptions(demo().getByLabelText('From year'), '1994')

    expect(demo().getByRole('status')).toHaveTextContent('0 tracks')
    expect(demo().getByText(/Nothing in the sample matches/)).toBeInTheDocument()
  })
})

describe('sample catalog', () => {
  it.each(SAMPLE_GENRES.map((genre) => genre.value))('shows every %s track by default range', (genre) => {
    const rule = { ...ruleFor(genre), exclude: '' }
    expect(matchTracks(rule)).toHaveLength(SAMPLE_TRACKS.filter((t) => t.genre === genre).length)
  })

  it('writes MQL the real parser accepts', () => {
    const mql = toMql(ruleFor('grunge'))
    expect(mql).toBe(
      'tracks where genre = "grunge" and year between 1991 and 1994 and artist != "Nirvana" order by year',
    )
    expect(parseMql(mql).ok).toBe(true)
  })
})
