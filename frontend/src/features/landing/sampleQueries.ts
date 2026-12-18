export type DemoColumnKey = 'title' | 'artist' | 'album' | 'year' | 'lengthMs' | 'genre' | 'type' | 'rating'

export interface DemoColumn {
  key: DemoColumnKey
  label: string
  numeric?: boolean
}

export interface DemoRow {
  id: string
  title: string
  artist?: string
  album?: string
  year: number
  lengthMs?: number
  genre?: string
  type?: string
  rating?: number
}

export interface DemoPreset {
  id: string
  label: string
  description: string
  mql: string
  entityLabel: string
  totalMatches: number
  columns: DemoColumn[]
  rows: DemoRow[]
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'grunge-90s',
    label: '90s grunge',
    description: 'Seattle staples from 1990 to 2004, leaving out Nirvana.',
    mql: 'tracks where genre = "grunge" and year between 1990 and 2004 and artist != "Nirvana"',
    entityLabel: 'tracks',
    totalMatches: 5,
    columns: [
      { key: 'title', label: 'Title' },
      { key: 'artist', label: 'Artist' },
      { key: 'album', label: 'Album' },
      { key: 'year', label: 'Year', numeric: true },
      { key: 'lengthMs', label: 'Length', numeric: true },
    ],
    rows: [
      {
        id: 't1',
        title: 'Black Hole Sun',
        artist: 'Soundgarden',
        album: 'Superunknown',
        year: 1994,
        lengthMs: 318_000,
      },
      {
        id: 't2',
        title: 'Alive',
        artist: 'Pearl Jam',
        album: 'Ten',
        year: 1991,
        lengthMs: 340_000,
      },
      {
        id: 't3',
        title: 'Rooster',
        artist: 'Alice in Chains',
        album: 'Dirt',
        year: 1992,
        lengthMs: 375_000,
      },
      {
        id: 't4',
        title: 'Nearly Lost You',
        artist: 'Screaming Trees',
        album: 'Sweet Oblivion',
        year: 1992,
        lengthMs: 247_000,
      },
      {
        id: 't5',
        title: 'Touch Me I’m Sick',
        artist: 'Mudhoney',
        album: 'Superfuzz Bigmuff',
        year: 1990,
        lengthMs: 154_000,
      },
    ],
  },
  {
    id: 'alt-rock-albums',
    label: 'Top alt-rock albums',
    description: 'Highest-voted grunge and alternative rock albums since 1990.',
    mql: 'albums where genre in ("grunge", "alternative rock") and year >= 1990 order by rating desc',
    entityLabel: 'albums',
    totalMatches: 4,
    columns: [
      { key: 'title', label: 'Album' },
      { key: 'artist', label: 'Artist' },
      { key: 'type', label: 'Type' },
      { key: 'year', label: 'Year', numeric: true },
      { key: 'rating', label: 'Votes', numeric: true },
    ],
    rows: [
      {
        id: 'a1',
        title: 'Superunknown',
        artist: 'Soundgarden',
        type: 'Album',
        year: 1994,
        rating: 42,
      },
      {
        id: 'a2',
        title: 'Ten',
        artist: 'Pearl Jam',
        type: 'Album',
        year: 1991,
        rating: 39,
      },
      {
        id: 'a3',
        title: 'Dirt',
        artist: 'Alice in Chains',
        type: 'Album',
        year: 1992,
        rating: 35,
      },
      {
        id: 'a4',
        title: 'Siamese Dream',
        artist: 'Smashing Pumpkins',
        type: 'Album',
        year: 1993,
        rating: 31,
      },
    ],
  },
  {
    id: 'pearl-jam-cuts',
    label: 'Pearl Jam (3–5 min)',
    description: 'Mid-length Pearl Jam recordings ordered chronologically.',
    mql: 'tracks where artist = "Pearl Jam" and length between 180 and 300 order by year',
    entityLabel: 'tracks',
    totalMatches: 4,
    columns: [
      { key: 'title', label: 'Title' },
      { key: 'album', label: 'Album' },
      { key: 'genre', label: 'Genre' },
      { key: 'year', label: 'Year', numeric: true },
      { key: 'lengthMs', label: 'Length', numeric: true },
    ],
    rows: [
      {
        id: 'p1',
        title: 'Even Flow',
        album: 'Ten',
        genre: 'grunge',
        year: 1991,
        lengthMs: 293_000,
      },
      {
        id: 'p2',
        title: 'Daughter',
        album: 'Vs.',
        genre: 'alternative rock',
        year: 1993,
        lengthMs: 235_000,
      },
      {
        id: 'p3',
        title: 'Corduroy',
        album: 'Vitalogy',
        genre: 'grunge',
        year: 1994,
        lengthMs: 277_000,
      },
      {
        id: 'p4',
        title: 'Given to Fly',
        album: 'Yield',
        genre: 'alternative rock',
        year: 1998,
        lengthMs: 241_000,
      },
    ],
  },
]
