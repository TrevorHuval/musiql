import { useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ThemeToggle } from '../../components/shell/ThemeToggle'
import { Icon, type IconName } from '../../components/ui/Icon'
import { formatDuration } from '../../lib/format'
import { highlightTokens, type TokenClass } from '../editor/advanced/highlight'
import {
  DEFAULT_RULE,
  SAMPLE_GENRES,
  artistsIn,
  matchTracks,
  ruleFor,
  toMql,
  type SampleRule,
} from './sampleCatalog'
import styles from './LandingPage.module.css'

const TOKEN_CLASSES: Record<TokenClass, string> = {
  entity: styles.entity,
  kw: styles.kw,
  str: styles.str,
  num: styles.num,
  op: styles.op,
  field: styles.field,
  plain: styles.plain,
}

const STEPS: { title: string; body: string }[] = [
  {
    title: 'Describe the music',
    body: 'Pick a genre, a stretch of years, an artist to leave out. Use dropdowns, or type MQL if you prefer.',
  },
  {
    title: 'Save the rule',
    body: 'MusiQL stores the question, not a frozen list of tracks. Check the matches before you save.',
  },
  {
    title: 'Open it any time',
    body: 'The rule re-runs against the catalog on every visit, so new matches turn up on their own.',
  },
]

const FEATURES: { icon: IconName; title: string; body: ReactNode }[] = [
  {
    icon: 'sliders',
    title: 'Two ways to write',
    body: 'The visual builder and the MQL editor describe the same playlist. Switch between them as you go.',
  },
  {
    icon: 'disc',
    title: 'A deep catalog',
    body: 'Artists, albums, tracks and genres come from MusicBrainz, the open music encyclopedia.',
  },
  {
    icon: 'library',
    title: 'Your own library',
    body: (
      <>
        Sync your saved Spotify tracks, then add <code>from library</code> to search only music you
        already love.
      </>
    ),
  },
  {
    icon: 'download',
    title: 'Take it with you',
    body: 'Export to Spotify or download an .m3u8 file. Linking Spotify is invite-only for now.',
  },
]

export function LandingPage() {
  return (
    <div className={styles.page}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <header className={`site-header ${styles.header}`}>
        <nav className="site-nav" aria-label="Primary">
          <Link to="/" className="wordmark" aria-label="MusiQL. Home">
            MusiQL<span>.</span>
          </Link>
          <div className={styles.navTools}>
            <a href="#demo" className={`nav-link ${styles.jumpLink}`}>
              Demo
            </a>
            <a href="#how" className={`nav-link ${styles.jumpLink}`}>
              How it works
            </a>
            <ThemeToggle />
            <Link to="/login" className="nav-link">
              Sign in
            </Link>
            <Link to="/register" className={`action action-primary ${styles.headerCta}`}>
              Create account
            </Link>
          </div>
        </nav>
      </header>

      <main id="main" tabIndex={-1} className={styles.main}>
        <section className={styles.hero} aria-labelledby="hero-heading">
          <div>
            <h1 id="hero-heading" className={styles.heroTitle}>
              A playlist is a query. <span>Describe it once and it stays live.</span>
            </h1>
            <p className={styles.heroLead}>
              Tell MusiQL what you want to hear, like grunge from the early 90s without Nirvana. It
              finds the tracks, and looks again every time you open the playlist.
            </p>
            <div className={styles.actions}>
              <Link to="/register" className="action action-primary">
                Create account
              </Link>
              <a href="#demo" className="action action-quiet">
                Try the demo
              </a>
            </div>
          </div>
          <HeroArt />
        </section>

        <Demo />

        <section id="how" className={styles.section} aria-labelledby="how-heading">
          <div className={styles.sectionHead}>
            <h2 id="how-heading">How it works</h2>
          </div>
          <ol className={styles.steps}>
            {STEPS.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.section} aria-labelledby="features-heading">
          <div className={styles.sectionHead}>
            <h2 id="features-heading">What you get</h2>
          </div>
          <ul className={styles.features}>
            {FEATURES.map((feature) => (
              <li key={feature.title}>
                <span className={styles.featureIcon}>
                  <Icon name={feature.icon} size={20} />
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.band} aria-labelledby="cta-heading">
          <div>
            <h2 id="cta-heading">Write your first playlist</h2>
            <p>All you need is an email address and a password.</p>
          </div>
          <Link to="/register" className="action action-primary">
            Create account
          </Link>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <p>MusiQL is open source. Catalog data from MusicBrainz.</p>
          <ul>
            <li>
              <a href="https://github.com/TrevorHuval/musiql">GitHub</a>
            </li>
            <li>
              <a href="https://musicbrainz.org">MusicBrainz</a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  )
}

function Demo() {
  const [rule, setRule] = useState<SampleRule>(DEFAULT_RULE)
  const fieldId = useId()

  const range = SAMPLE_GENRES.find((option) => option.value === rule.genre)!
  const years = Array.from({ length: range.to - range.from + 1 }, (_, i) => range.from + i)
  const tracks = matchTracks(rule)
  const count = `${tracks.length} ${tracks.length === 1 ? 'track' : 'tracks'}`

  return (
    <section id="demo" className={styles.section} aria-labelledby="demo-heading">
      <div className={styles.sectionHead}>
        <h2 id="demo-heading">Try a rule</h2>
        <p>Change any part of the rule. The query and the playlist follow.</p>
      </div>

      <div className={styles.demo}>
        <div className={styles.rule}>
          <fieldset className={styles.genres}>
            <legend>Genre</legend>
            {SAMPLE_GENRES.map((option) => (
              <label key={option.value}>
                <input
                  type="radio"
                  name={`${fieldId}-genre`}
                  checked={rule.genre === option.value}
                  onChange={() => setRule(ruleFor(option.value))}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </fieldset>

          <div className={styles.years}>
            <div className={styles.control}>
              <label htmlFor={`${fieldId}-from`}>From year</label>
              <select
                id={`${fieldId}-from`}
                value={rule.from}
                onChange={(event) => setRule({ ...rule, from: Number(event.target.value) })}
              >
                {years
                  .filter((year) => year <= rule.to)
                  .map((year) => (
                    <option key={year}>{year}</option>
                  ))}
              </select>
            </div>
            <div className={styles.control}>
              <label htmlFor={`${fieldId}-to`}>To year</label>
              <select
                id={`${fieldId}-to`}
                value={rule.to}
                onChange={(event) => setRule({ ...rule, to: Number(event.target.value) })}
              >
                {years
                  .filter((year) => year >= rule.from)
                  .map((year) => (
                    <option key={year}>{year}</option>
                  ))}
              </select>
            </div>
          </div>

          <div className={styles.control}>
            <label htmlFor={`${fieldId}-exclude`}>Leave out</label>
            <select
              id={`${fieldId}-exclude`}
              value={rule.exclude}
              onChange={(event) => setRule({ ...rule, exclude: event.target.value })}
            >
              <option value="">Nobody</option>
              {artistsIn(rule.genre).map((artist) => (
                <option key={artist}>{artist}</option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.output}>
          <div className={styles.query}>
            <h3>Your rule in MQL</h3>
            <code>
              {highlightTokens(toMql(rule)).map((token, index) => (
                <span key={index} className={TOKEN_CLASSES[token.cls]}>
                  {token.text}
                </span>
              ))}
            </code>
          </div>

          <div className={styles.results}>
            <div className={styles.resultsHead}>
              <h3>Playlist</h3>
              <span role="status">{count}</span>
            </div>
            {tracks.length === 0 ? (
              <p className={styles.empty}>Nothing in the sample matches. Try a wider span of years.</p>
            ) : (
              <ol>
                {tracks.map((track) => (
                  <li key={track.title}>
                    <span className={styles.trackTitle}>{track.title}</span>
                    <span className={styles.trackMeta}>
                      {track.artist} · {track.album}
                    </span>
                    <span className={styles.trackYear}>{track.year}</span>
                    <span className={styles.trackLength}>{formatDuration(track.lengthMs)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
      <p className={styles.note}>
        This demo searches {SAMPLE_GENRES.length * 6} sample tracks. Your account searches the full
        catalog.
      </p>
    </section>
  )
}

/** Rows meet a rule; the ones that match carry on as the playlist. */
function HeroArt() {
  const rows = [
    { width: 76, match: false },
    { width: 98, match: true },
    { width: 62, match: false },
    { width: 86, match: true },
    { width: 104, match: true },
    { width: 70, match: false },
    { width: 92, match: true },
  ]

  return (
    <svg className={styles.heroArt} viewBox="0 0 320 238" fill="none" aria-hidden="true">
      {rows.map((row, index) => {
        const y = 14 + index * 35
        return (
          <g key={y}>
            <rect
              className={row.match ? styles.artMatch : styles.artMiss}
              x={8}
              y={y - 5}
              width={row.width}
              height={10}
              rx={5}
            />
            {row.match && (
              <>
                <path className={styles.artPath} d={`M${row.width + 18} ${y}H194`} />
                <circle className={styles.artDot} cx={208} cy={y} r={6} />
                <rect className={styles.artMatch} x={224} y={y - 5} width={row.width - 10} height={10} rx={5} />
              </>
            )}
          </g>
        )
      })}
      <path className={styles.artRule} d="M150 4V234" />
    </svg>
  )
}
