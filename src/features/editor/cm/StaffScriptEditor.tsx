import { Annotation, EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import type { InputMode, ParseError } from '../../../music/model/types'
import { createStaffScriptExtensions, diagnosticsTransaction } from './staffscript-extensions'

export type StaffScriptEditorHandle = {
  focus: () => void
  /** Current selection as document offsets. */
  getSelection: () => { from: number, to: number }
  /** Moves the caret and keeps it in view. */
  setCursor: (position: number) => void
}

type StaffScriptEditorProps = {
  value: string
  mode: InputMode
  errors: ParseError[]
  placeholder?: string
  onChange: (value: string) => void
  onRender: () => void
  onCursorChange?: (position: number) => void
  ref?: Ref<StaffScriptEditorHandle>
}

const externalChange = Annotation.define<boolean>()

export function StaffScriptEditor({ value, mode, errors, placeholder, onChange, onRender, onCursorChange, ref }: StaffScriptEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const viewRef = useRef<EditorView | null>(null)
  const latest = useRef({ mode, onChange, onRender, onCursorChange })
  useEffect(() => {
    latest.current = { mode, onChange, onRender, onCursorChange }
  })

  useImperativeHandle(ref, () => ({
    focus: () => viewRef.current?.focus(),
    getSelection: () => {
      const range = viewRef.current?.state.selection.main
      return { from: range?.from ?? 0, to: range?.to ?? 0 }
    },
    setCursor: (position) => {
      const view = viewRef.current
      if (!view) return
      const anchor = Math.max(0, Math.min(position, view.state.doc.length))
      view.dispatch({ selection: { anchor }, scrollIntoView: true })
      view.focus()
    },
  }), [])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: value,
        extensions: [
          createStaffScriptExtensions({
            getMode: () => latest.current.mode,
            onRender: () => latest.current.onRender(),
            ...(placeholder ? { placeholder } : {}),
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged && !update.transactions.some((transaction) => transaction.annotation(externalChange))) {
              latest.current.onChange(update.state.doc.toString())
            }
            if (update.selectionSet || update.docChanged) {
              latest.current.onCursorChange?.(update.state.selection.main.head)
            }
          }),
        ],
      }),
    })
    viewRef.current = view

    return () => {
      view.destroy()
      viewRef.current = null
    }
    // The editor is created once; later prop changes are pushed in by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const view = viewRef.current
    if (!view || view.state.doc.toString() === value) return
    // Replace only the differing middle so undo history, folds and scroll position survive external edits.
    const current = view.state.doc.toString()
    let start = 0
    const shortest = Math.min(current.length, value.length)
    while (start < shortest && current[start] === value[start]) start += 1
    let currentEnd = current.length
    let valueEnd = value.length
    while (currentEnd > start && valueEnd > start && current[currentEnd - 1] === value[valueEnd - 1]) {
      currentEnd -= 1
      valueEnd -= 1
    }
    view.dispatch({
      changes: { from: start, to: currentEnd, insert: value.slice(start, valueEnd) },
      annotations: externalChange.of(true),
    })
  }, [value])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch(diagnosticsTransaction(view.state, errors))
  }, [errors, value])

  return <div className="staffscript-editor__host" ref={hostRef} />
}
