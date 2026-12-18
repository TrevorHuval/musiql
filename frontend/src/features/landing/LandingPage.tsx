import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ThemeToggle } from '../../components/shell/ThemeToggle'
import { Icon, type IconName } from '../../components/ui/Icon'
import { LivePill } from '../../components/ui/misc'
import { formatDuration } from '../../lib/format'
import { highlightTokens, type TokenClass } from '../editor/advanced/highlight'
import { DEMO_PRESETS, type DemoColumn, type DemoRow } from './sampleQueries'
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

interface FeatureItem {
  icon: IconName
  title: string
  body: ReactNode
}

const FEATURES: FeatureItem[] = [
  {
    icon: 'sliders',
    title: 'Visual builder & MQL',
    body: 'Compose filters with dropdowns or edit MQL directly. Both stay in sync with inline validation before a query runs.',
  },
  {
    icon: 'spark',
    title: 'Playlists stay live',
    body: 'Store the definition instead of a frozen track list. Every time you open a playlist, it re-runs against the catalog.',
  },
  {
    icon: 'link',
    title: 'Spotify & M3U export',
    body: 'Download any track playlist as .m3u8 or sync it to Spotify without touching tracks you added by hand.',
  },
  {
    icon: 'library',
    title: 'Scoped to your library',
    body: (
      <>
        Sync your saved tracks and query them with <code>from library</code> to slice the music you already love.
      </>
    ),
  },
]

function formatCell(row: DemoRow, column: DemoColumn): string {
  const value = row[column.key]
  if (value == null) return '—'
  if (column.key === 'lengthMs' && typeof value === 'number') {
    return formatDuration(value)
  }
  return String(value)
}

export function LandingPage() {
  const [selectedId, setSelectedId] = useState(DEMO_PRESETS[0].id)
  const [hasSwitched, setHasSwitched] = useState(false)

  const activePreset = DEMO_PRESETS.find((preset) => preset.id === selectedId) ?? DEMO_PRESETS[0]
  const tokens = highlightTokens(activePreset.mql)

  function handleSelectPreset(id: string) {
    if (id === selectedId) return
    setSelectedId(id)
    setHasSwitched(true)
  }

  return (
    <div className={styles.page}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <header className="site-header">
        <nav className="site-nav" aria-label="Primary">
          <Link to="/" className="wordmark" aria-label="MusiQL home">
            MusiQL<span>.</span>
          </Link>
          <div className={`nav-tools ${styles.navTools}`}>
            <ThemeToggle />
            <Link to="/login" className={`nav-link press ${styles.signInLink}`}>
              Sign in
            </Link>
            <Link to="/register" className={`action action-primary action-sm press ${styles.ctaButton}`}>
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <main id="main" className={`site-width ${styles.main}`}>
        <section className={styles.hero} aria-labelledby="hero-heading">
          <p className="eyebrow">Query-driven playlists</p>
          <h1 id="hero-heading" className={styles.heroTitle}>
            A playlist is a query.
          </h1>
          <p className={styles.heroLead}>
            Write a rule once and MusiQL keeps your track list live as the catalog grows.
          </p>
          <div className={styles.heroActions}>
            <Link to="/register" className="action action-primary press">
              Get started
            </Link>
            <Link to="/login" className="action action-quiet press">
              Sign in
            </Link>
          </div>
          <div className={`chip-list ${styles.heroChips}`} aria-label="Key capabilities">
            <span className="chip">Visual builder &amp; MQL</span>
            <span className="chip">MusicBrainz catalog</span>
            <span className="chip">Spotify &amp; M3U export</span>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="demo-heading">
          <div className={styles.sectionHeader}>
            <p className="eyebrow">Interactive preview</p>
            <h2 id="demo-heading" className={styles.sectionTitle}>
              Try an MQL query
            </h2>
            <p className={styles.sectionSub}>
              Pick a preset to see the query and the sample playlist it produces.
            </p>
          </div>

          <div className={styles.demoShell}>
            <div className={styles.demoTop}>
              <div className={styles.presetGroup} role="group" aria-label="Sample playlist queries">
                {DEMO_PRESETS.map((preset) => {
                  const pressed = preset.id === activePreset.id
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className="filter"
                      aria-pressed={pressed}
                      onClick={() => handleSelectPreset(preset.id)}
                    >
                      {preset.label}
                    </button>
                  )
                })}
              </div>
              <LivePill />
            </div>

            <div className={styles.queryBox}>
              <div className={styles.queryMeta}>
                <span className="eyebrow">MQL</span>
                <p className={styles.queryDescription}>{activePreset.description}</p>
              </div>
              <code
                key={activePreset.id}
                className={`${styles.queryCode} ${hasSwitched ? 'dissolve-in' : ''}`}
              >
                {tokens.map((token, index) => (
                  <span key={index} className={TOKEN_CLASSES[token.cls]}>
                    {token.text}
                  </span>
                ))}
              </code>
            </div>

            <div className={styles.resultsCard}>
              <div className={styles.resultsHead}>
                <span className="eyebrow">Sample results</span>
                <span className={styles.resultsCount} aria-live="polite">
                  {activePreset.totalMatches} {activePreset.entityLabel}
                </span>
              </div>
              <div className={styles.tableScroll}>
                <table
                  key={activePreset.id}
                  className={`${styles.table} ${hasSwitched ? 'dissolve-in' : ''}`}
                >
                  <thead>
                    <tr>
                      {activePreset.columns.map((column) => (
                        <th
                          key={column.key}
                          scope="col"
                          className={column.numeric ? styles.numCol : undefined}
                        >
                          {column.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activePreset.rows.map((row) => (
                      <tr key={row.id}>
                        {activePreset.columns.map((column) => (
                          <td
                            key={column.key}
                            data-label={column.label}
                            className={column.numeric ? styles.numCell : undefined}
                          >
                            {formatCell(row, column)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <p className={styles.demoFootnote}>
              Hardcoded sample data shown above. <Link to="/register">Create a free account</Link> to run
              queries against the full catalog.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="features-heading">
          <div className={styles.sectionHeader}>
            <p className="eyebrow">Why MusiQL</p>
            <h2 id="features-heading" className={styles.sectionTitle}>
              Built for listeners who think in rules
            </h2>
          </div>

          <ul className={styles.featureGrid}>
            {FEATURES.map((feature) => (
              <li key={feature.title}>
                <article className={`card ${styles.featureCard}`}>
                  <span className={styles.featureIcon} aria-hidden="true">
                    <Icon name={feature.icon} size={18} />
                  </span>
                  <div className={styles.featureCopy}>
                    <h3 className="card-title">{feature.title}</h3>
                    <p className="card-body">{feature.body}</p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`site-width ${styles.footerInner}`}>
          <div className={styles.footerBrand}>
            <span className={styles.footerWordmark}>
              MusiQL<span>.</span>
            </span>
            <p className={styles.footerNote}>
              GPL-3.0 open source. Catalog data from MusicBrainz.
            </p>
          </div>
          <ul className={styles.footerLinks}>
            <li>
              <Link to="/login">Sign in</Link>
            </li>
            <li>
              <Link to="/register">Get started</Link>
            </li>
            <li>
              <a
                href="https://github.com/TrevorHuval/musiql"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
                <Icon name="external" size={13} />
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  )
}
