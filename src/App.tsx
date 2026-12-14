import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  FileJson,
  Lock,
  Redo2,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  StepForward,
  Undo2,
  Upload,
  Users,
} from 'lucide-react'
import {
  analyze,
  assign,
  champions,
  legal,
  next,
  parseGrid,
  parseGridFile,
  pool,
  recommend,
  roles,
  samples,
} from './engine'
import {
  createSeries,
  currentDraft,
  draftChampion,
  redo,
  resetSeries,
  switchGame,
  undo,
} from './engine/series'
import { profiles, scout } from './engine/scouting'
import type { Series } from './engine/series'
import type { Action, Champion, Match, Role, Side } from './engine'
import { RadarChart } from './components/RadarChart'
import { AdvantageCurve } from './components/AdvantageCurve'
import { TempoPanel } from './components/TempoPanel'
import './styles.css'

type SeriesFormat = 3 | 5
type CenterTab = 'analytics' | 'scouting'

function getSideActions(actions: Action[], side: Side, type: 'ban' | 'pick') {
  return actions.filter((a) => a.side === side && a.type === type)
}

export default function App() {
  const [series, setSeries] = useState<Series>(() => createSeries(5))
  const [blueTeam, setBlueTeam] = useState('Northstar')
  const [redTeam, setRedTeam] = useState('Ember')
  const [roleFilter, setRoleFilter] = useState<Role | 'ALL'>('ALL')
  const [query, setQuery] = useState('')
  const [activeTab, setActiveTab] = useState<CenterTab>('analytics')
  const [importedMatches, setImportedMatches] = useState<Match[]>(samples)
  const [importSource, setImportSource] = useState<string>('Built-in Synthetic Series Samples')
  const [selectedScoutTeam, setSelectedScoutTeam] = useState<string>('Northstar')
  const [jsonInput, setJsonInput] = useState('')
  const [importError, setImportError] = useState<string | null>(null)
  const [importWarnings, setImportWarnings] = useState<string[]>([])
  const searchRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const draft = useMemo(() => currentDraft(series), [series])
  const step = next(draft)
  const analysis = useMemo(() => analyze(draft), [draft])
  const recs = useMemo(() => recommend(draft, 5), [draft])

  const scoutTeams = useMemo(() => {
    const names = new Set<string>()
    for (const m of importedMatches) {
      names.add(m.blue)
      names.add(m.red)
    }
    return [...names]
  }, [importedMatches])

  const activeScoutReport = useMemo(() => {
    const target = scoutTeams.includes(selectedScoutTeam)
      ? selectedScoutTeam
      : (scoutTeams[0] ?? 'Northstar')
    return scout(importedMatches, target)
  }, [importedMatches, scoutTeams, selectedScoutTeam])

  const blueBans = getSideActions(draft.actions, 'blue', 'ban')
  const redBans = getSideActions(draft.actions, 'red', 'ban')
  const bluePicks = getSideActions(draft.actions, 'blue', 'pick')
  const redPicks = getSideActions(draft.actions, 'red', 'pick')

  const blueChamps = bluePicks.map((a) => pool.get(a.id)!).filter(Boolean)
  const redChamps = redPicks.map((a) => pool.get(a.id)!).filter(Boolean)
  const blueRoles = useMemo(() => assign(blueChamps) ?? [], [blueChamps])
  const redRoles = useMemo(() => assign(redChamps) ?? [], [redChamps])

  const usedInGame = useMemo(() => new Set(draft.actions.map((a) => a.id)), [draft.actions])
  const fearlessSet = useMemo(() => new Set(draft.fearless), [draft.fearless])

  const canUndo = series.games[series.current].length > 0
  const canRedo = series.future[series.current].length > 0
  const canAdvance =
    series.current === series.games.length - 1 &&
    draft.actions.length === 20 &&
    series.games.length < series.bestOf

  const filteredChampions = useMemo(() => {
    const q = query.trim().toLowerCase()
    return champions.filter((c) => {
      if (roleFilter !== 'ALL' && !c.roles.includes(roleFilter)) return false
      if (q && !c.name.toLowerCase().includes(q) && !c.id.includes(q)) return false
      return true
    })
  }, [roleFilter, query])

  const handleSelectChampion = (id: string) => {
    if (!legal(draft, id)) return
    setSeries((prev) => draftChampion(prev, id))
  }

  const handleUndo = () => setSeries((prev) => undo(prev))
  const handleRedo = () => setSeries((prev) => redo(prev))

  const handleAdvanceGame = () => {
    if (!canAdvance) return
    setSeries((prev) => switchGame(prev, prev.games.length))
  }

  const handleSwitchGame = (index: number) => {
    if (index < 0 || index >= series.games.length) return
    setSeries((prev) => switchGame(prev, index))
  }

  const handleFormatChange = (bestOf: SeriesFormat) => {
    setSeries(createSeries(bestOf))
  }

  const handleReset = () => {
    setSeries((prev) => resetSeries(prev))
  }

  const handleLoadMatch = (match: Match) => {
    setBlueTeam(match.blue)
    setRedTeam(match.red)
    setSeries((prev) => {
      const nextSeries = createSeries(prev.bestOf)
      nextSeries.games[0] = match.actions
      return nextSeries
    })
    setActiveTab('analytics')
  }

  const handleParseText = () => {
    setImportError(null)
    setImportWarnings([])
    try {
      const parsed = parseGrid(jsonInput)
      setImportedMatches(parsed)
      setImportSource('Pasted GRID / JSONL Feed')
      setImportWarnings(parsed.flatMap((m) => m.warnings))
      if (parsed[0]) setSelectedScoutTeam(parsed[0].blue)
    } catch (err) {
      setImportError((err as Error).message)
    }
  }

  const handleLoadGridDemo = async () => {
    setImportError(null)
    setImportWarnings([])
    try {
      const res = await fetch('./synthetic-grid.json')
      if (!res.ok) throw Error(`Failed to load sample GRID feed (${res.status})`)
      const text = await res.text()
      const parsed = parseGrid(text)
      setImportedMatches(parsed)
      setImportSource('Bundled Synthetic GRID Telemetry Feed (synthetic-grid.json)')
      setImportWarnings(parsed.flatMap((m) => m.warnings))
      if (parsed[0]) setSelectedScoutTeam(parsed[0].blue)
    } catch (err) {
      setImportError((err as Error).message)
    }
  }

  const handleFileUpload = async (file: File) => {
    setImportError(null)
    setImportWarnings([])
    try {
      const parsed = await parseGridFile(file)
      setImportedMatches(parsed)
      setImportSource(`Imported file: ${file.name}`)
      setImportWarnings(parsed.flatMap((m) => m.warnings))
      if (parsed[0]) setSelectedScoutTeam(parsed[0].blue)
    } catch (err) {
      setImportError((err as Error).message)
    }
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        setSeries((prev) => undo(prev))
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault()
        setSeries((prev) => redo(prev))
      } else if (e.key === '/' && document.activeElement !== searchRef.current) {
        if ((document.activeElement as HTMLElement)?.tagName !== 'TEXTAREA') {
          e.preventDefault()
          searchRef.current?.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const phaseText = step
    ? `${step.side === 'blue' ? blueTeam : redTeam} · ${step.type === 'ban' ? 'Ban' : 'Pick'} (Step ${draft.actions.length + 1}/20)`
    : `Game ${series.current + 1} Draft Complete`

  const phaseClass = step ? step.side : 'done'

  const renderSidePanel = (
    side: Side,
    teamName: string,
    bans: Action[],
    sideChamps: Champion[],
    assignedRoles: Role[],
  ) => {
    const isBanTurn = step?.side === side && step.type === 'ban'
    const isPickTurn = step?.side === side && step.type === 'pick'

    return (
      <section className={`side-panel ${side}`} aria-label={`${teamName} draft board`}>
        <div className="side-head">
          <span className="side-name">{teamName}</span>
          <span className="side-meta">
            {side === 'blue' ? 'Blue Side' : 'Red Side'} · {sideChamps.length}/5
          </span>
        </div>

        <div className="ban-row" aria-label={`${teamName} bans`}>
          {Array.from({ length: 5 }).map((_, idx) => {
            const action = bans[idx]
            const champ = action ? pool.get(action.id) : null
            const isActive = isBanTurn && idx === bans.length
            return (
              <div
                key={idx}
                className={`ban-slot ${champ ? 'filled' : ''} ${isActive ? 'active-turn' : ''}`}
                title={champ ? `Banned: ${champ.name}` : `Ban slot ${idx + 1}`}
              >
                {champ ? champ.name : `B${idx + 1}`}
              </div>
            )
          })}
        </div>

        <div className="pick-list" aria-label={`${teamName} picks`}>
          {Array.from({ length: 5 }).map((_, idx) => {
            const champ = sideChamps[idx]
            const role = assignedRoles[idx]
            const isActive = isPickTurn && idx === sideChamps.length
            return (
              <div
                key={idx}
                className={`pick-slot ${champ ? 'filled' : ''} ${isActive ? 'active-turn' : ''}`}
              >
                <div className="pick-top">
                  {champ ? (
                    <span className="pick-champ">{champ.name}</span>
                  ) : (
                    <span className="pick-empty">
                      {isActive ? 'Selecting pick…' : `Pick Slot ${idx + 1}`}
                    </span>
                  )}
                  <span className="role-chip">{role ?? (champ ? champ.roles[0] : `P${idx + 1}`)}</span>
                </div>
                {champ && (
                  <div className="tag-row">
                    {champ.roles.length > 1 && (
                      <span className="mini-tag">Flex: {champ.roles.join('/')}</span>
                    )}
                    {champ.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="mini-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>
    )
  }

  return (
    <div className="studio-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">C9</div>
          <div>
            <h1 className="brand-title">Draft Studio · Fearless</h1>
            <div className="brand-sub">
              LoL Macro Scouting &amp; Fearless Bo{series.bestOf} Draft Desk · Game {series.current + 1}/{series.bestOf}
            </div>
          </div>
        </div>

        <div className={`phase-banner ${phaseClass}`} role="status" aria-live="polite">
          <span className="phase-dot" />
          <span>{phaseText}</span>
        </div>

        <div className="topbar-controls">
          <button
            type="button"
            className={`btn ${series.bestOf === 3 ? 'btn-primary' : ''}`}
            onClick={() => handleFormatChange(3)}
          >
            Bo3
          </button>
          <button
            type="button"
            className={`btn ${series.bestOf === 5 ? 'btn-primary' : ''}`}
            onClick={() => handleFormatChange(5)}
          >
            Bo5
          </button>
          {series.games.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`btn ${series.current === idx ? 'btn-gold' : ''}`}
              onClick={() => handleSwitchGame(idx)}
            >
              G{idx + 1}
            </button>
          ))}
          <button type="button" className="btn" onClick={handleUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
            <Undo2 size={14} /> Undo
          </button>
          <button type="button" className="btn" onClick={handleRedo} disabled={!canRedo} title="Redo (Ctrl+Y)">
            <Redo2 size={14} /> Redo
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={handleAdvanceGame}
            disabled={!canAdvance}
            title="Lock all 10 picked champions and open the next Fearless game"
          >
            <StepForward size={14} /> Next Game
          </button>
          <button type="button" className="btn" onClick={handleReset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </header>

      {draft.fearless.length > 0 && (
        <div className="fearless-strip" role="region" aria-label="Fearless locked champions">
          <span className="fearless-label">
            <Lock size={14} /> Fearless Locked ({draft.fearless.length})
          </span>
          <div className="fearless-pills">
            {draft.fearless.map((id) => (
              <span key={id} className="fearless-pill">
                {pool.get(id)?.name ?? id}
              </span>
            ))}
          </div>
        </div>
      )}

      <main className="desk-grid">
        {renderSidePanel('blue', blueTeam, blueBans, blueChamps, blueRoles)}

        <div className="center-col">
          <section className="panel" aria-label="Live draft recommendations">
            <div className="panel-head">
              <h2 className="panel-title">
                <Sparkles size={15} color="#00aeef" />
                {step
                  ? `Top ${step.type === 'ban' ? 'Ban Targets' : 'Pick Recommendations'} (${step.side === 'blue' ? 'Blue' : 'Red'})`
                  : 'Game Draft Complete — Advance to Lock Fearless Pool'}
              </h2>
              <span className="panel-note">Deterministic synergy, counter &amp; flex-role solver</span>
            </div>

            {recs.length > 0 ? (
              <div className="rec-grid">
                {recs.map((rec) => (
                  <button
                    key={rec.champion.id}
                    type="button"
                    className="rec-card"
                    onClick={() => handleSelectChampion(rec.champion.id)}
                  >
                    <div className="rec-top">
                      <span className="rec-name">{rec.champion.name}</span>
                      <span className="rec-score">{rec.score}</span>
                    </div>
                    <div className="rec-reasons">
                      {rec.reasons.slice(0, 3).map((r, i) => (
                        <span key={i}>• {r}</span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="panel-note">
                All 20 ban/pick steps are locked. Click <strong>Next Game</strong> to carry all 10 picked champions into the Fearless lock bar, or review the Draft Advantage Index below.
              </div>
            )}
          </section>

          <section className="panel" aria-label="Champion pool">
            <div className="pool-toolbar">
              <div className="search-box">
                <Search size={14} className="search-icon" />
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${champions.length} champions… (press /)`}
                  aria-label="Search champions"
                />
              </div>
              <div className="role-filters" role="group" aria-label="Filter by role">
                {(['ALL', ...roles] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`role-btn ${roleFilter === r ? 'active' : ''}`}
                    onClick={() => setRoleFilter(r)}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="champ-grid">
              {filteredChampions.map((champ) => {
                const isFearless = fearlessSet.has(champ.id)
                const isUsed = usedInGame.has(champ.id)
                const canPlay = legal(draft, champ.id)
                return (
                  <button
                    key={champ.id}
                    type="button"
                    className={`champ-tile ${isFearless ? 'fearless' : ''}`}
                    disabled={!canPlay}
                    onClick={() => handleSelectChampion(champ.id)}
                    title={
                      isFearless
                        ? 'Locked by Fearless Draft from a previous game'
                        : isUsed
                          ? 'Already banned or picked in this game'
                          : !canPlay && step
                            ? 'No valid role assignment remaining for this side'
                            : `${champ.name} (${champ.roles.join('/')})`
                    }
                  >
                    <span className="champ-name">{champ.name}</span>
                    <span className="champ-roles">{champ.roles.join(' / ')}</span>
                    {isFearless && <span className="champ-status">Fearless Locked</span>}
                  </button>
                )
              })}
            </div>
          </section>

          <section className="panel" aria-label="Tactical analytics and GRID scouting">
            <div className="panel-head">
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={`btn btn-tab ${activeTab === 'analytics' ? 'active' : ''}`}
                  onClick={() => setActiveTab('analytics')}
                >
                  <Activity size={14} /> Tactical Telemetry &amp; DAI
                </button>
                <button
                  type="button"
                  className={`btn btn-tab ${activeTab === 'scouting' ? 'active' : ''}`}
                  onClick={() => setActiveTab('scouting')}
                >
                  <FileJson size={14} /> Macro Scouting &amp; GRID Import
                </button>
              </div>
              <span className="panel-note">
                {activeTab === 'analytics'
                  ? 'Draft Advantage Index (0–100) · Heuristic composition model, not empirical win probability'
                  : importSource}
              </span>
            </div>

            {activeTab === 'analytics' ? (
              <div className="analytics-grid">
                <div>
                  <RadarChart blue={analysis.blue} red={analysis.red} />
                </div>
                <div>
                  <div className="dai-bar-wrap">
                    <div className="dai-header">
                      <strong style={{ color: '#00aeef' }}>Blue Index: {analysis.edge}</strong>
                      <span style={{ color: '#8ea2bc' }}>Draft Advantage Index (Neutral = 50)</span>
                      <strong style={{ color: '#f04e5e' }}>Red Index: {100 - analysis.edge}</strong>
                    </div>
                    <div className="dai-track">
                      <div className="dai-fill" style={{ width: `${analysis.edge}%` }} />
                      <div className="dai-mid" />
                    </div>
                  </div>

                  <AdvantageCurve curve={analysis.curve} />

                  <ul className="insight-list" style={{ marginTop: 10 }}>
                    {analysis.insights.slice(0, 6).map((line, i) => (
                      <li
                        key={i}
                        className={`insight-item ${line.startsWith('Blue') ? 'blue' : line.startsWith('Red') ? 'red' : ''}`}
                      >
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="scouting-grid">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="match-card">
                    <div className="match-top">
                      <span className="match-title">
                        <Users size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                        Team Scouting Report ({activeScoutReport.team})
                      </span>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {scoutTeams.map((t) => (
                          <button
                            key={t}
                            type="button"
                            className={`role-btn ${activeScoutReport.team === t ? 'active' : ''}`}
                            onClick={() => setSelectedScoutTeam(t)}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="panel-note">
                      Games: {activeScoutReport.games} · Blue: {activeScoutReport.blue.wins}/{activeScoutReport.blue.games}
                      {activeScoutReport.blue.rate !== null ? ` (${activeScoutReport.blue.rate}%)` : ''} · Red:{' '}
                      {activeScoutReport.red.wins}/{activeScoutReport.red.games}
                      {activeScoutReport.red.rate !== null ? ` (${activeScoutReport.red.rate}%)` : ''}
                    </div><TempoPanel tempo={activeScoutReport.tempo} />
                    <div className="tag-row">
                      {activeScoutReport.byRole.map((r) => (
                        <span key={r.role} className="mini-tag">
                          {r.role} depth {r.depth}:{' '}
                          {r.pool
                            .slice(0, 2)
                            .map((p) => pool.get(p.id)?.name ?? p.id)
                            .join(', ') || '—'}
                        </span>
                      ))}
                    </div>
                    <TempoPanel tempo={activeScoutReport.tempo} />
                  </div>

                  <div className="sample-list">
                    {importedMatches.map((m, idx) => (
                      <div key={idx} className="match-card">
                        <div className="match-top">
                          <span className="match-title">
                            {m.name} — {m.blue} vs {m.red}
                          </span>
                          {m.name.startsWith('Synthetic') && (
                            <span className="badge-synthetic">Synthetic Sample</span>
                          )}
                        </div>
                        <div className="panel-note">
                          {m.actions.length}/20 steps · Winner: {m.winner ? m.winner.toUpperCase() : 'Unspecified'}
                        </div>
                        <div>
                          <button type="button" className="btn btn-primary" onClick={() => handleLoadMatch(m)}>
                            Load Draft to Desk
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="dropzone">
                    <div className="panel-title" style={{ fontSize: 13 }}>
                      <Upload size={14} color="#00aeef" /> Import GRID-Style Feed (.json / .jsonl / .zst)
                    </div>
                    <div className="panel-note">
                      Local JSON, JSONL and Zstandard import. Tested on synthetic feeds only.
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,.jsonl,.zst"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) void handleFileUpload(f)
                      }}
                    />
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload size={13} /> Choose GRID File
                      </button>
                      <button
                        type="button"
                        className="btn btn-gold"
                        onClick={() => void handleLoadGridDemo()}
                      >
                        Load Sample GRID JSON
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          setImportedMatches(samples)
                          setImportSource('Built-in Synthetic Series Samples')
                          setImportError(null)
                          setImportWarnings([])
                        }}
                      >
                        Restore Synthetic Samples
                      </button>
                    </div>

                    <textarea
                      className="json-textarea"
                      value={jsonInput}
                      onChange={(e) => setJsonInput(e.target.value)}
                      placeholder="Or paste raw GRID Series State JSON / JSONL here…"
                      aria-label="Paste GRID JSON or JSONL"
                    />
                    <button
                      type="button"
                      className="btn"
                      onClick={handleParseText}
                      disabled={!jsonInput.trim()}
                    >
                      Parse Pasted GRID JSON
                    </button>

                    {importError && (
                      <div className="error-box" role="alert">
                        <ShieldAlert size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                        {importError}
                      </div>
                    )}
                    {importWarnings.length > 0 && (
                      <div className="warning-box">
                        Warnings: {importWarnings.slice(0, 3).join(' · ')}
                      </div>
                    )}
                  </div>

                  {importedMatches === samples && profiles.map((prof) => (
                    <div key={prof.team} className="match-card">
                      <div className="match-top">
                        <span className="match-title">{prof.team} Roster Tendencies</span>
                        <span className="badge-synthetic">{prof.label}</span>
                      </div>
                      <div className="panel-note">
                        Blue {prof.blue.wins}/{prof.blue.games} ({Math.round(100*prof.blue.wins/prof.blue.games)}%) · Red {prof.red.wins}/{prof.red.games} ({Math.round(100*prof.red.wins/prof.red.games)}%) · First-pick priority:{' '}
                        <strong>{pool.get(prof.firstPick)?.name ?? prof.firstPick}</strong>
                      </div>
                      <div className="panel-note">{prof.plan}</div><TempoPanel tempo={prof.tempo} />
                      <div className="tag-row">
                        {prof.roster.map((r) => (
                          <span key={r.role} className="mini-tag">
                            {r.role} ({r.player}): {r.depth} champs
                          </span>
                        ))}
                      </div>
                      <TempoPanel tempo={prof.tempo} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {renderSidePanel('red', redTeam, redBans, redChamps, redRoles)}
      </main>

      <footer className="footer-note">
        <span>
          Draft Studio · Fearless (Category 2: LoL Macro Scouting &amp; Draft Management) · MIT License
        </span>
        <span>
          Built-in series &amp; rosters are labeled Synthetic samples · All scoring is deterministic and runs 100% locally.
        </span>
      </footer>
    </div>
  )
}

