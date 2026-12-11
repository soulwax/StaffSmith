import type { InputMode, Score } from '../music/model/types'

export type ComposerAssistResult = {
  summary: string
  keyCenter: string
  suggestedMode: InputMode
  generatedInput: string
  notes: string[]
}

export type SavedProject = {
  id: string
  title: string
  mode: InputMode
  input: string
  score: Score | null
  musicXml: string | null
  analysis: ComposerAssistResult | null
  createdAt: string
  updatedAt: string
}

export type SaveProjectRequest = {
  id?: string
  title?: string
  mode: InputMode
  input: string
  score: Score | null
  musicXml: string | null
  analysis?: ComposerAssistResult | null
}

export type ProjectListResponse = {
  projects: SavedProject[]
}

export type ApiErrorResponse = {
  error: string
  missingEnv?: string[]
}
