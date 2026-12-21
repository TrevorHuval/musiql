import { generateMql } from '../../mql/generate'
import { emptyState, newCondition, newGroup, newSortKey } from '../../mql/types'

export type SampleGenre = 'grunge' | 'post-punk' | 'trip hop'

export interface SampleTrack {
  title: string
  artist: string
  album: string
  year: number
  lengthMs: number
  genre: SampleGenre
}

export interface SampleRule {
  genre: SampleGenre
  from: number
  to: number
  /** Artist to leave out, or an empty string to keep everyone. */
  exclude: string
}

export const SAMPLE_GENRES: { value: SampleGenre; label: string; from: number; to: number }[] = [
  { value: 'grunge', label: 'Grunge', from: 1991, to: 1994 },
  { value: 'post-punk', label: 'Post-punk', from: 1979, to: 1984 },
  { value: 'trip hop', label: 'Trip hop', from: 1991, to: 1998 },
]

const minutes = (min: number, sec: number) => (min * 60 + sec) * 1000

// A handful of real recordings, enough to make the rules visibly bite. The app itself
// queries the MusicBrainz catalog; nothing here is fetched.
export const SAMPLE_TRACKS: SampleTrack[] = [
  { title: 'Smells Like Teen Spirit', artist: 'Nirvana', album: 'Nevermind', year: 1991, lengthMs: minutes(5, 1), genre: 'grunge' },
  { title: 'Even Flow', artist: 'Pearl Jam', album: 'Ten', year: 1991, lengthMs: minutes(4, 53), genre: 'grunge' },
  { title: 'Rooster', artist: 'Alice in Chains', album: 'Dirt', year: 1992, lengthMs: minutes(6, 15), genre: 'grunge' },
  { title: 'Nearly Lost You', artist: 'Screaming Trees', album: 'Sweet Oblivion', year: 1992, lengthMs: minutes(4, 7), genre: 'grunge' },
  { title: 'Heart-Shaped Box', artist: 'Nirvana', album: 'In Utero', year: 1993, lengthMs: minutes(4, 41), genre: 'grunge' },
  { title: 'Black Hole Sun', artist: 'Soundgarden', album: 'Superunknown', year: 1994, lengthMs: minutes(5, 18), genre: 'grunge' },
  { title: 'Disorder', artist: 'Joy Division', album: 'Unknown Pleasures', year: 1979, lengthMs: minutes(3, 29), genre: 'post-punk' },
  { title: 'She’s Lost Control', artist: 'Joy Division', album: 'Unknown Pleasures', year: 1979, lengthMs: minutes(3, 57), genre: 'post-punk' },
  { title: 'A Forest', artist: 'The Cure', album: 'Seventeen Seconds', year: 1980, lengthMs: minutes(5, 55), genre: 'post-punk' },
  { title: 'Spellbound', artist: 'Siouxsie and the Banshees', album: 'Juju', year: 1981, lengthMs: minutes(3, 17), genre: 'post-punk' },
  { title: 'Age of Consent', artist: 'New Order', album: 'Power, Corruption & Lies', year: 1983, lengthMs: minutes(5, 16), genre: 'post-punk' },
  { title: 'The Killing Moon', artist: 'Echo & the Bunnymen', album: 'Ocean Rain', year: 1984, lengthMs: minutes(5, 47), genre: 'post-punk' },
  { title: 'Unfinished Sympathy', artist: 'Massive Attack', album: 'Blue Lines', year: 1991, lengthMs: minutes(5, 8), genre: 'trip hop' },
  { title: 'Glory Box', artist: 'Portishead', album: 'Dummy', year: 1994, lengthMs: minutes(5, 6), genre: 'trip hop' },
  { title: 'Sour Times', artist: 'Portishead', album: 'Dummy', year: 1994, lengthMs: minutes(4, 14), genre: 'trip hop' },
  { title: 'Hell Is Round the Corner', artist: 'Tricky', album: 'Maxinquaye', year: 1995, lengthMs: minutes(3, 47), genre: 'trip hop' },
  { title: '6 Underground', artist: 'Sneaker Pimps', album: 'Becoming X', year: 1996, lengthMs: minutes(4, 5), genre: 'trip hop' },
  { title: 'Teardrop', artist: 'Massive Attack', album: 'Mezzanine', year: 1998, lengthMs: minutes(5, 30), genre: 'trip hop' },
]

export const DEFAULT_RULE: SampleRule = { genre: 'grunge', from: 1991, to: 1994, exclude: 'Nirvana' }

export function ruleFor(genre: SampleGenre): SampleRule {
  if (genre === DEFAULT_RULE.genre) return DEFAULT_RULE
  const range = SAMPLE_GENRES.find((option) => option.value === genre)!
  return { genre, from: range.from, to: range.to, exclude: '' }
}

export function artistsIn(genre: SampleGenre): string[] {
  const names = SAMPLE_TRACKS.filter((track) => track.genre === genre).map((track) => track.artist)
  return [...new Set(names)].sort()
}

export function matchTracks(rule: SampleRule): SampleTrack[] {
  return SAMPLE_TRACKS.filter(
    (track) =>
      track.genre === rule.genre &&
      track.year >= rule.from &&
      track.year <= rule.to &&
      track.artist !== rule.exclude,
  ).sort((a, b) => a.year - b.year)
}

/** The rule as MQL, written by the same generator the playlist builder uses. */
export function toMql(rule: SampleRule): string {
  const conditions = [
    { ...newCondition('genre', '='), value: rule.genre },
    { ...newCondition('year', 'between'), value: String(rule.from), valueHigh: String(rule.to) },
  ]
  if (rule.exclude) conditions.push({ ...newCondition('artist', '!='), value: rule.exclude })

  return generateMql(
    {
      ...emptyState('tracks'),
      root: { ...newGroup('and'), children: conditions },
      sort: [newSortKey('year')],
    },
    (field) => (field === 'year' ? 'number' : 'string'),
  )
}
