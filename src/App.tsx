import {
  CircleHelp,
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  Gauge,
  Info,
  LayoutDashboard,
  Columns2,
  SquarePen,
  BookOpen,
  Music2,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Ruler,
  Save,
  Sun,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import './app.css'
import { SectionCard } from './components/SectionCard'
import { AboutPage } from './features/about/AboutPage'
import { EditorPanel } from './features/editor/EditorPanel'
import { EXAMPLES } from './features/editor/examples'
import { SyntaxHelp } from './features/help/SyntaxHelp'
import { ScorePreview } from './features/renderer/ScorePreview'
import type {
  ApiErrorResponse,
  ComposerAssistResult,
  ProjectListResponse,
  SavedProject,
  SaveProjectRequest,
} from './lib/apiTypes'
import { copyText, downloadTextFile, toSafeFilename } from './lib/fileActions'
import { getScoreInsights } from './music/analysis/scoreInsights'
import type { InputMode, ParseError, ParseResult, Score } from './music/model/types'
import { scoreToMusicXml } from './music/musicxml/scoreToMusicXml'
import {
  DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS,
  DEFAULT_PART_LAYOUT_PRESET,
  normalizePartLayoutPresetId,
  type AdvancedPartLayoutSettings,
  type PartLayoutPresetId,
} from './music/musicxml/sheetOptions'
import { parseScoreInput } from './music/parser'

type RenderState = {
  input: string
  mode: InputMode
  parseResult: ParseResult<Score>
  musicXml: string | null
  lastUpdated: string
}

type LocalDraft = {
  projectId: string | null
  projectTitle: string
  mode: InputMode
  input: string
  partLayoutPresetId: PartLayoutPresetId
  advancedLayoutSettings: AdvancedPartLayoutSettings
  analysis: ComposerAssistResult | null
}

const AUTOSAVE_KEY = 'staffsmith:draft:v2'
const THEME_KEY = 'staffsmith:theme'
const DEFAULT_PROJECT_TITLE = 'Minuet of the Storm'
const LEGACY_PROJECT_TITLE = 'Untitled sketch'
const API_TIMEOUT_MS = 45_000
const API_PREFLIGHT_TIMEOUT_MS = 3_000
type AppView = 'workspace' | 'help' | 'about'
type WorkspaceLayout = 'split' | 'editor' | 'score'

function formatModeLabel(mode: InputMode) {
  return mode === 'notes' ? 'StaffScript' : 'StaffScript (legacy chords)'
}

function formatProjectTimestamp(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function getCurrentView(): AppView {
  if (window.location.hash === '#/help') {
    return 'help'
  }

  if (window.location.hash === '#/about') {
    return 'about'
  }

  return 'workspace'
}

function renderInput(
  mode: InputMode,
  input: string,
  title = DEFAULT_PROJECT_TITLE,
  partLayoutPresetId: PartLayoutPresetId = DEFAULT_PART_LAYOUT_PRESET,
  advancedLayoutSettings: AdvancedPartLayoutSettings = DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS,
): RenderState {
  const parseResult = parseScoreInput(mode, input)
  const layoutOptions = partLayoutPresetId === 'advanced' ? advancedLayoutSettings : {}
  const musicXml = parseResult.ok
    ? scoreToMusicXml(parseResult.value, {
      title,
      staffLabel: '',
      partLayoutPreset: partLayoutPresetId,
      showTempo: true,
      ...layoutOptions,
      ...(parseResult.value.metadata.tempoBpm !== undefined && { tempoBpm: parseResult.value.metadata.tempoBpm }),
    })
    : null

  return {
    input,
    mode,
    parseResult,
    musicXml,
    lastUpdated: new Date().toLocaleTimeString(),
  }
}

function summarizeErrors(errors: ParseError[]): string {
  if (errors.length === 0) {
    return 'Ready to render.'
  }

  return `${errors.length} parse error${errors.length === 1 ? '' : 's'} found.`
}

async function fetchJson<T>(url: string, init: RequestInit, fallbackMessage: string, timeoutMs = API_TIMEOUT_MS): Promise<T> {
  if (url.startsWith('/api/') && url !== '/api/health') {
    await assertApiAvailable(fallbackMessage)
  }

  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
    })
    const contentType = response.headers.get('content-type') ?? ''

    if (!contentType.includes('application/json')) {
      throw new Error(getNonJsonApiMessage(
        response,
        fallbackMessage,
        'API is not returning JSON. In local development, run pnpm dev:full so Vercel API routes are available.',
      ))
    }

    const body = await response.json() as T & ApiErrorResponse
    if (!response.ok) {
      throw new Error(getApiErrorMessage(body, fallbackMessage))
    }

    return body
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(`${fallbackMessage} timed out after ${Math.round(timeoutMs / 1000)} seconds. In local development, run pnpm dev:full so the API route is available.`)
    }

    throw error
  } finally {
    window.clearTimeout(timeoutId)
  }
}

function getApiErrorMessage(body: Partial<ApiErrorResponse>, fallbackMessage: string) {
  return coerceMessage(body.error, fallbackMessage)
}

function getErrorMessage(error: unknown, fallbackMessage: string) {
  if (error instanceof Error) {
    return coerceMessage(error.message, fallbackMessage)
  }

  return coerceMessage(error, fallbackMessage)
}

function coerceMessage(value: unknown, fallbackMessage: string): string {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed && trimmed !== '[object Object]' ? trimmed : fallbackMessage
  }

  if (typeof value === 'object' && value !== null) {
    for (const key of ['message', 'error', 'detail', 'details']) {
      const nestedValue = (value as Record<string, unknown>)[key]
      const nestedMessage = coerceMessage(nestedValue, '')
      if (nestedMessage) {
        return nestedMessage
      }
    }
  }

  return fallbackMessage
}

async function assertApiAvailable(fallbackMessage: string) {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), API_PREFLIGHT_TIMEOUT_MS)

  try {
    const response = await fetch('/api/health', {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    const contentType = response.headers.get('content-type') ?? ''

    if (!contentType.includes('application/json')) {
      throw new Error(getNonJsonApiMessage(
        response,
        fallbackMessage,
        'API is not running. In local development, use pnpm dev:full instead of pnpm dev so Vercel API routes are available.',
      ))
    }

    if (!response.ok) {
      const body = await response.json() as ApiErrorResponse
      throw new Error(getApiErrorMessage(body, fallbackMessage))
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(`${fallbackMessage} API health check timed out. In local development, use pnpm dev:full so Vercel API routes are available.`)
    }

    throw error
  } finally {
    window.clearTimeout(timeoutId)
  }
}

function getNonJsonApiMessage(response: Response, fallbackMessage: string, localDevelopmentMessage: string) {
  if (response.status === 401 || response.status === 403) {
    return `${fallbackMessage} Vercel returned an HTML authentication page instead of JSON. Use the public production domain, or disable deployment protection for this URL.`
  }

  return `${fallbackMessage} ${localDevelopmentMessage}`
}

const initialExample = EXAMPLES[0] ?? {
  id: 'fallback',
  label: 'Fallback',
  mode: 'notes' as const,
  description: 'Fallback example.',
  input: 'C4 q, E4 q, G4 h',
}

function loadLocalDraft(): LocalDraft | null {
  try {
    const rawDraft = window.localStorage.getItem(AUTOSAVE_KEY)
    if (!rawDraft) {
      return null
    }

    const draft = JSON.parse(rawDraft) as Partial<LocalDraft>
    if ((draft.mode !== 'notes' && draft.mode !== 'chords') || typeof draft.input !== 'string') {
      return null
    }

    const draftProjectTitle = typeof draft.projectTitle === 'string' ? draft.projectTitle.trim() : ''

    return {
      projectId: typeof draft.projectId === 'string' ? draft.projectId : null,
      projectTitle: draftProjectTitle && draftProjectTitle !== LEGACY_PROJECT_TITLE
        ? draft.projectTitle as string
        : DEFAULT_PROJECT_TITLE,
      mode: draft.mode,
      input: draft.input.includes('[object Object]') ? initialExample.input : draft.input,
      partLayoutPresetId: normalizePartLayoutPresetId(draft.partLayoutPresetId),
      advancedLayoutSettings: normalizeAdvancedLayoutSettings(draft.advancedLayoutSettings),
      analysis: draft.analysis ?? null,
    }
  } catch {
    return null
  }
}

function normalizeNumber(value: unknown, fallback: number, min: number, max: number) {
  const numericValue = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numericValue)) {
    return fallback
  }

  return Math.max(min, Math.min(max, numericValue))
}

function normalizeAdvancedLayoutSettings(value: unknown): AdvancedPartLayoutSettings {
  const draft = typeof value === 'object' && value !== null
    ? value as Partial<AdvancedPartLayoutSettings>
    : {}

  return {
    pageFormat: draft.pageFormat === 'nine-by-twelve' ? 'nine-by-twelve' : DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS.pageFormat,
    measuresPerSystem: Math.round(normalizeNumber(draft.measuresPerSystem, DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS.measuresPerSystem, 1, 12)),
    systemsPerPageTarget: Math.round(normalizeNumber(draft.systemsPerPageTarget, DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS.systemsPerPageTarget, 1, 13)),
    minimumSystemGapMm: normalizeNumber(draft.minimumSystemGapMm, DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS.minimumSystemGapMm, 1, 18),
    insideMarginMm: normalizeNumber(draft.insideMarginMm, DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS.insideMarginMm, 4, 30),
    outsideMarginMm: normalizeNumber(draft.outsideMarginMm, DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS.outsideMarginMm, 4, 30),
    topMarginMm: normalizeNumber(draft.topMarginMm, DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS.topMarginMm, 4, 36),
    bottomMarginMm: normalizeNumber(draft.bottomMarginMm, DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS.bottomMarginMm, 4, 36),
    previewNoteScale: Math.round(normalizeNumber(draft.previewNoteScale, DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS.previewNoteScale, 50, 140)),
    previewSystemSpacing: Math.round(normalizeNumber(draft.previewSystemSpacing, DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS.previewSystemSpacing, 60, 150)),
  }
}

export function App() {
  const [initialDraft] = useState<LocalDraft | null>(() => loadLocalDraft())
  const [state, setState] = useState<RenderState>(() => renderInput(
    initialDraft?.mode ?? initialExample.mode,
    initialDraft?.input ?? initialExample.input,
    initialDraft?.projectTitle ?? DEFAULT_PROJECT_TITLE,
    initialDraft?.partLayoutPresetId ?? DEFAULT_PART_LAYOUT_PRESET,
    initialDraft?.advancedLayoutSettings ?? DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS,
  ))
  const [view, setView] = useState<AppView>(() => getCurrentView())
  const [workspaceLayout, setWorkspaceLayout] = useState<WorkspaceLayout>('split')
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  const [projectId, setProjectId] = useState<string | null>(initialDraft?.projectId ?? null)
  const [projectTitle, setProjectTitle] = useState(initialDraft?.projectTitle ?? DEFAULT_PROJECT_TITLE)
  const [projects, setProjects] = useState<SavedProject[]>([])
  const [partLayoutPresetId, setPartLayoutPresetId] = useState<PartLayoutPresetId>(
    initialDraft?.partLayoutPresetId ?? DEFAULT_PART_LAYOUT_PRESET,
  )
  const [advancedLayoutSettings, setAdvancedLayoutSettings] = useState<AdvancedPartLayoutSettings>(
    initialDraft?.advancedLayoutSettings ?? DEFAULT_ADVANCED_PART_LAYOUT_SETTINGS,
  )
  const [analysis, setAnalysis] = useState<ComposerAssistResult | null>(initialDraft?.analysis ?? null)
  const [isSaving, setIsSaving] = useState(false)
  const [recentOpen, setRecentOpen] = useState(false)
  const [isInspectorOpen, setIsInspectorOpen] = useState(false)
  const [serverMessage, setServerMessage] = useState<string | null>(null)

  const activeScore = state.parseResult.ok ? state.parseResult.value : null
  const warnings = state.parseResult.warnings
  const errors = state.parseResult.errors
  const insights = useMemo(() => getScoreInsights(activeScore), [activeScore])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      window.localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Theme selection still works for this session when storage is unavailable.
    }
  }, [theme])

  useEffect(() => {
    const handleHashChange = () => setView(getCurrentView())
    window.addEventListener('hashchange', handleHashChange)

    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    const draft: LocalDraft = {
      projectId,
      projectTitle,
      mode: state.mode,
      input: state.input,
      partLayoutPresetId,
      advancedLayoutSettings,
      analysis,
    }

    window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(draft))
  }, [
    advancedLayoutSettings,
    analysis,
    partLayoutPresetId,
    projectId,
    projectTitle,
    state.input,
    state.mode,
  ])

  const updateDraft = (mode: InputMode, input: string) => {
    setState(renderInput(mode, input, projectTitle, partLayoutPresetId, advancedLayoutSettings))
    setServerMessage(null)
  }

  const handleRender = (mode: InputMode, input: string) => {
    setState(renderInput(mode, input, projectTitle, partLayoutPresetId, advancedLayoutSettings))
  }

  const handleProjectTitleChange = (title: string) => {
    setProjectTitle(title)
    setState((current) => renderInput(current.mode, current.input, title, partLayoutPresetId, advancedLayoutSettings))
  }

  const handlePartLayoutPresetChange = (presetId: PartLayoutPresetId) => {
    setPartLayoutPresetId(presetId)
    setState((current) => renderInput(current.mode, current.input, projectTitle, presetId, advancedLayoutSettings))
  }

  const handleAdvancedLayoutSettingsChange = (settings: AdvancedPartLayoutSettings) => {
    const normalizedSettings = normalizeAdvancedLayoutSettings(settings)
    setAdvancedLayoutSettings(normalizedSettings)

    if (partLayoutPresetId === 'advanced') {
      setState((current) => renderInput(current.mode, current.input, projectTitle, partLayoutPresetId, normalizedSettings))
    }
  }

  const handleSelectExample = (exampleId: string) => {
    const example = EXAMPLES.find((entry) => entry.id === exampleId)
    if (!example) {
      return
    }

    setProjectId(null)
    setProjectTitle(example.label)
    setAnalysis(null)
    setState(renderInput(example.mode, example.input, example.label, partLayoutPresetId, advancedLayoutSettings))
    setServerMessage(null)
  }

  const saveCurrentProject = async () => {
    setIsSaving(true)
    setServerMessage(null)

    try {
      const payload: SaveProjectRequest = {
        title: projectTitle,
        mode: state.mode,
        input: state.input,
        score: activeScore,
        musicXml: state.musicXml,
        analysis,
      }
      if (projectId) {
        payload.id = projectId
      }

      const body = await fetchJson<{ project?: SavedProject }>('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }, 'Project could not be saved.')

      if (!body.project) {
        throw new Error('Project could not be saved.')
      }
      setProjectId(body.project.id)
      setProjectTitle(body.project.title)
      setProjects((current) => [body.project!, ...current.filter((project) => project.id !== body.project!.id)])
      setServerMessage('Project saved.')
    } catch (error) {
      setServerMessage(getErrorMessage(error, 'Project could not be saved.'))
    } finally {
      setIsSaving(false)
    }
  }

  const refreshProjects = async () => {
    setServerMessage(null)

    try {
      const body = await fetchJson<ProjectListResponse>('/api/projects', {}, 'Projects could not be loaded.')

      setProjects(body.projects)
      setServerMessage(body.projects.length > 0 ? 'Projects loaded.' : 'No saved projects yet.')
    } catch (error) {
      setServerMessage(getErrorMessage(error, 'Projects could not be loaded.'))
    }
  }

  const loadProject = (project: SavedProject) => {
    setProjectId(project.id)
    setProjectTitle(project.title)
    setAnalysis(project.analysis)
    setState(renderInput(project.mode, project.input, project.title, partLayoutPresetId, advancedLayoutSettings))
    setRecentOpen(false)
    setServerMessage(`Loaded ${project.title}.`)
  }

  const newSketch = () => {
    setProjectId(null)
    setProjectTitle(DEFAULT_PROJECT_TITLE)
    setAnalysis(null)
    setState(renderInput(initialExample.mode, initialExample.input, DEFAULT_PROJECT_TITLE, partLayoutPresetId, advancedLayoutSettings))
    setRecentOpen(false)
    setServerMessage('New sketch ready.')
  }

  const exportProject = () => {
    downloadTextFile(
      `${toSafeFilename(projectTitle)}.staffsmith.json`,
      JSON.stringify({
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        projectId,
        title: projectTitle,
        mode: state.mode,
        input: state.input,
        score: activeScore,
        musicXml: state.musicXml,
        partLayoutPresetId,
        advancedLayoutSettings,
        analysis,
      }, null, 2),
      'application/json;charset=utf-8',
    )
    setServerMessage('Project export created.')
  }

  const copySource = async () => {
    await copyText(state.input)
    setServerMessage('Source copied.')
  }

  const copyMusicXml = async () => {
    if (!state.musicXml) {
      return
    }

    await copyText(state.musicXml)
    setServerMessage('MusicXML copied.')
  }

  const downloadMusicXml = () => {
    if (!state.musicXml) {
      return
    }

    downloadTextFile(`${toSafeFilename(projectTitle)}.musicxml`, state.musicXml, 'application/vnd.recordare.musicxml+xml;charset=utf-8')
    setServerMessage('MusicXML export created.')
  }

  const printScore = () => {
    window.print()
  }

  return (
    <div className="app-shell">
      <header className="workspace-header">
        <div className="brand-lockup">
          <img className="brand-mark" src="/favicon.svg" alt="" aria-hidden="true" />
          <h1>StaffSmith</h1>
        </div>
        <div className="header-project-console" aria-label="Project console">
          <label className="visually-hidden" htmlFor="project-title">
            Title
          </label>
          <input
            id="project-title"
            className="project-title-input"
            value={projectTitle}
            onChange={(event) => handleProjectTitleChange(event.target.value)}
            placeholder={DEFAULT_PROJECT_TITLE}
          />
          <div className="header-project-actions">
            <button type="button" className="icon-button" onClick={newSketch} aria-label="New sketch" title="New sketch">
              <FilePlus2 size={17} aria-hidden="true" />
            </button>
            <button type="button" className="icon-button" onClick={saveCurrentProject} disabled={isSaving} aria-label="Save project" title="Save project">
              <Save size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={() => {
                if (!recentOpen) void refreshProjects()
                setRecentOpen(!recentOpen)
              }}
              aria-label="Recent projects"
              aria-expanded={recentOpen}
              aria-controls="recent-projects"
              title="Recent projects"
            >
              <FolderOpen size={17} aria-hidden="true" />
            </button>
            <button type="button" className="icon-button" onClick={copySource} aria-label="Copy source" title="Copy source">
              <Copy size={17} aria-hidden="true" />
            </button>
            <button type="button" className="icon-button" onClick={exportProject} aria-label="Export project" title="Export project">
              <Download size={17} aria-hidden="true" />
            </button>
          </div>
          {recentOpen ? (
            <div id="recent-projects" className="recent-projects" onKeyDown={(event) => { if (event.key === 'Escape') setRecentOpen(false) }}>
              <div className="recent-projects__header">
                <strong>Recent projects</strong>
                <button type="button" className="ghost-button" onClick={() => setRecentOpen(false)}>Close</button>
              </div>
              {serverMessage ? <p className="recent-projects__message" role="status">{serverMessage}</p> : null}
              {projects.length > 0 ? (
                <div className="project-list" aria-label="Recent saved projects">
                  {projects.map((project) => (
                    <button key={project.id} type="button" className="project-row" onClick={() => loadProject(project)}>
                      <span className="project-row__title">{project.title}</span>
                      <span className="project-row__meta">
                        <span className={project.mode === 'notes' ? 'project-mode-pill project-mode-pill--notes' : 'project-mode-pill project-mode-pill--chords'}>
                          {formatModeLabel(project.mode)}
                        </span>
                        <span>{formatProjectTimestamp(project.updatedAt)}</span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
        {view === 'workspace' ? (
          <div className="workspace-layout-switch" role="group" aria-label="Workspace layout">
            <button type="button" className={workspaceLayout === 'split' ? 'is-active' : ''} aria-pressed={workspaceLayout === 'split'} onClick={() => setWorkspaceLayout('split')} title="Editor and score">
              <Columns2 size={16} aria-hidden="true" /><span>Split</span>
            </button>
            <button type="button" className={workspaceLayout === 'editor' ? 'is-active' : ''} aria-pressed={workspaceLayout === 'editor'} onClick={() => setWorkspaceLayout('editor')} title="Expand editor">
              <SquarePen size={16} aria-hidden="true" /><span>Editor</span>
            </button>
            <button type="button" className={workspaceLayout === 'score' ? 'is-active' : ''} aria-pressed={workspaceLayout === 'score'} onClick={() => setWorkspaceLayout('score')} title="Expand score as a two-page spread">
              <BookOpen size={16} aria-hidden="true" /><span>Score</span>
            </button>
          </div>
        ) : null}
        <nav className="workspace-nav" aria-label="Primary">
          <a className={view === 'workspace' ? 'is-active' : ''} href="#/" aria-label="Workspace" title="Workspace">
            <LayoutDashboard size={17} aria-hidden="true" />
          </a>
          <a className={view === 'help' ? 'is-active' : ''} href="#/help" aria-label="Syntax help" title="Syntax help">
            <CircleHelp size={17} aria-hidden="true" />
          </a>
          <a
            className={view === 'about' ? 'is-active' : ''}
            href="#/about"
            aria-label="About"
            title="About"
          >
            <Info size={17} aria-hidden="true" />
          </a>
        </nav>
        <button
          type="button"
          className="icon-button theme-toggle"
          onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
          aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
        >
          {theme === 'light' ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
        </button>
        <div className="workspace-metrics" aria-label="Current score summary">
          <span title="StaffScript mode">
            <Music2 size={15} aria-hidden="true" />
            StaffScript
          </span>
          <span title="Measure count">
            <Ruler size={15} aria-hidden="true" />
            {activeScore ? `${insights.measureCount} m.` : '0 m.'}
          </span>
          <span title={activeScore ? 'Pitch range' : 'Parse status'}>
            <Gauge size={15} aria-hidden="true" />
            {activeScore ? insights.pitchRange : summarizeErrors(errors)}
          </span>
          <button
            type="button"
            className="inspector-toggle icon-button"
            onClick={() => setIsInspectorOpen((current) => !current)}
            aria-expanded={isInspectorOpen}
            aria-controls="score-inspector"
            aria-label={isInspectorOpen ? 'Close inspector' : 'Open inspector'}
            title={isInspectorOpen ? 'Close inspector' : 'Open inspector'}
          >
            {isInspectorOpen ? <PanelRightClose size={17} aria-hidden="true" /> : <PanelRightOpen size={17} aria-hidden="true" />}
          </button>
        </div>
      </header>

      {serverMessage && !recentOpen ? (
        <div className="project-notice">
          <span role="status">{serverMessage}</span>
          <button type="button" className="ghost-button" onClick={() => setServerMessage(null)} aria-label="Dismiss message">×</button>
        </div>
      ) : null}

      {view === 'help' ? (
        <main className="help-layout">
          <SyntaxHelp />
        </main>
      ) : view === 'about' ? (
        <main className="help-layout">
          <AboutPage />
        </main>
      ) : (
      <main className={`layout layout--${workspaceLayout}`}>
        <div className="workbench-column" hidden={workspaceLayout === 'score'}>
          <EditorPanel
            examples={EXAMPLES}
            input={state.input}
            mode={state.mode}
            errors={errors}
            onDraftChange={updateDraft}
            onRender={handleRender}
            onSelectExample={handleSelectExample}
          />

        </div>

        <div className="preview-column" hidden={workspaceLayout === 'editor'}>
          <ScorePreview
            spread={workspaceLayout === 'score'}
            musicXml={state.musicXml}
            title={projectTitle}
            partLayoutPresetId={partLayoutPresetId}
            advancedLayoutSettings={advancedLayoutSettings}
            onPartLayoutPresetChange={handlePartLayoutPresetChange}
            onAdvancedLayoutSettingsChange={handleAdvancedLayoutSettingsChange}
            onCopyMusicXml={copyMusicXml}
            onDownloadMusicXml={downloadMusicXml}
            onPrintScore={printScore}
          />
        </div>
        <aside
          id="score-inspector"
          className={isInspectorOpen ? 'inspector-sidebar is-open' : 'inspector-sidebar'}
          aria-label="Score inspector"
        >
          <div className="inspector-sidebar__header">
            <h2>Inspector</h2>
            <button type="button" className="ghost-button" onClick={() => setIsInspectorOpen(false)}>
              Close
            </button>
          </div>
          <SectionCard title="Status" tone={errors.length > 0 ? 'danger' : 'success'}>
            <p className={errors.length > 0 ? 'status-line status-line--error' : 'status-line'}>
              {summarizeErrors(errors)}
            </p>
            <p className="muted">Last render: {state.lastUpdated}</p>
            {activeScore ? (
              <dl className="score-stats score-stats--compact">
                <div>
                  <dt>Measures</dt>
                  <dd>{activeScore.measures.length}</dd>
                </div>
                <div>
                  <dt>Events</dt>
                  <dd>{activeScore.metadata.totalEvents}</dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>
                    {activeScore.metadata.beats}/{activeScore.metadata.beatType}
                  </dd>
                </div>
              </dl>
            ) : null}
            {warnings.length > 0 ? (
              <ul className="compact-list">
                {warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            ) : null}
          </SectionCard>

          <SectionCard title="Score Intelligence">
            <dl className="score-stats score-stats--stacked">
              <div>
                <dt>Range</dt>
                <dd>{insights.pitchRange}</dd>
              </div>
              <div>
                <dt>Density</dt>
                <dd>{insights.density}</dd>
              </div>
              <div>
                <dt>Durations</dt>
                <dd>{insights.topDurations}</dd>
              </div>
              <div>
                <dt>Harmony</dt>
                <dd>{insights.chordPalette}</dd>
              </div>
            </dl>
          </SectionCard>

          <SectionCard title="Parse Details">
            {errors.length > 0 ? (
              <ul className="error-list">
                {errors.map((error) => (
                  <li key={`${error.index}-${error.message}`}>
                    <strong>
                      Line {error.line}, Col {error.column}
                    </strong>{' '}
                    {error.message}
                    {error.token ? <span className="parse-error-token"> Token: {error.token}</span> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">
                Parsed successfully. StaffScript generated canonical MusicXML ready for preview and export.
              </p>
            )}
          </SectionCard>
        </aside>
      </main>
      )}
    </div>
  )
}
