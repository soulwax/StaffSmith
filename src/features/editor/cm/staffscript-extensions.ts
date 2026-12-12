import {
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
  type Completion as CmCompletion,
  type CompletionContext,
  type CompletionResult,
} from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentWithTab, toggleBlockComment, toggleLineComment } from '@codemirror/commands'
import { bracketMatching, foldGutter, foldKeymap, foldService } from '@codemirror/language'
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint'
import { EditorState, RangeSetBuilder, type EditorState as State, type Extension } from '@codemirror/state'
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  placeholder as placeholderExtension,
} from '@codemirror/view'
import type { InputMode, ParseError } from '../../../music/model/types'
import { getCompletions } from '../completions'
import { highlightStaffScript } from '../highlighting'

/** Colors every StaffScript token with the same classes the rest of the app already themes. */
const staffScriptHighlighter = ViewPlugin.fromClass(class {
  decorations: DecorationSet

  constructor(view: EditorView) {
    this.decorations = buildDecorations(view.state)
  }

  update(update: ViewUpdate) {
    if (update.docChanged) {
      this.decorations = buildDecorations(update.state)
    }
  }
}, { decorations: (plugin) => plugin.decorations })

function buildDecorations(state: State): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>()
  const tokens = highlightStaffScript(state.doc.toString())
    .filter((token) => token.end > token.start)
    .sort((a, b) => a.start - b.start || a.end - b.end)
  let lastEnd = 0

  for (const token of tokens) {
    if (token.start < lastEnd) continue
    builder.add(token.start, token.end, Decoration.mark({ class: token.className }))
    lastEnd = token.end
  }

  return builder.finish()
}

/** Folds `section name { … }`, `repeat n { … }` and `left { … }` blocks. */
const blockFolding = foldService.of((state, lineStart, lineEnd) => {
  const text = state.doc.sliceString(lineStart, lineEnd)
  const open = text.lastIndexOf('{')
  if (open === -1 || text.slice(open + 1).trim()) return null

  const source = state.doc.sliceString(lineStart + open)
  let depth = 0
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]
    if (char === '{') depth += 1
    if (char === '}') {
      depth -= 1
      if (depth === 0) {
        return index > 1 ? { from: lineStart + open + 1, to: lineStart + open + index } : null
      }
    }
  }
  return null
})

export function staffScriptCompletionSource(getMode: () => InputMode) {
  return (context: CompletionContext): CompletionResult | null => {
    const items = getCompletions(context.state.doc.toString(), context.pos, getMode(), context.explicit)
    const first = items[0]
    if (!first) return null

    const options: CmCompletion[] = items.map((item) => ({
      label: item.label,
      detail: item.detail,
      type: item.label.startsWith('@') ? 'property'
        : item.label.startsWith(':') || /^[A-G][#b]?(?:m|maj|dim|aug|sus|add|\d)/.test(item.label) ? 'class'
          : /^(section|repeat|use|left)$/.test(item.label) ? 'keyword' : 'text',
      apply: (view) => {
        view.dispatch({
          changes: { from: item.start, to: item.end, insert: item.insert },
          selection: { anchor: item.start + (item.cursor ?? item.insert.length) },
          userEvent: 'input.complete',
        })
      },
    }))

    return { from: first.start, to: Math.max(...items.map((item) => item.end)), options, filter: false }
  }
}

/**
 * Parser offsets refer to the macro-expanded text, so squiggles are anchored on the offending token's nearest
 * occurrence in the source instead of the raw index.
 */
export function parseErrorsToDiagnostics(state: State, errors: ParseError[]): Diagnostic[] {
  const doc = state.doc.toString()
  const diagnostics: Diagnostic[] = []

  for (const error of errors) {
    const token = error.token?.trim()
    if (!token) continue

    let best = -1
    let from = doc.indexOf(token)
    while (from !== -1) {
      if (best === -1 || Math.abs(from - error.index) < Math.abs(best - error.index)) best = from
      from = doc.indexOf(token, from + 1)
    }
    if (best === -1) continue

    diagnostics.push({ from: best, to: best + token.length, severity: 'error', message: error.message })
  }

  return diagnostics
}

export function diagnosticsTransaction(state: State, errors: ParseError[]) {
  return setDiagnostics(state, parseErrorsToDiagnostics(state, errors))
}

const editorTheme = EditorView.theme({
  '&': {
    height: '100%',
    color: 'var(--ed-ink)',
    backgroundColor: 'var(--ed-bg)',
    fontSize: '0.95rem',
  },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': {
    fontFamily: '"Cascadia Code", "JetBrains Mono", "SFMono-Regular", Consolas, monospace',
    lineHeight: '1.65',
  },
  '.cm-content': { caretColor: 'var(--ed-ink)', padding: '8px 0' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--ed-ink)', borderLeftWidth: '2px' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: 'var(--ed-selection)' },
  '.cm-activeLine': { backgroundColor: 'var(--ed-active-line)' },
  '.cm-gutters': {
    fontSize: '0.78em',
    backgroundColor: 'var(--ed-gutter-bg)',
    color: 'var(--ed-gutter-ink)',
    border: 'none',
    borderRight: '1px solid var(--ed-border)',
  },
  '.cm-activeLineGutter': { backgroundColor: 'var(--ed-active-line)', color: 'var(--ed-ink)' },
  '.cm-matchingBracket': { backgroundColor: 'var(--ed-selection)', outline: '1px solid var(--ed-accent)' },
  '.cm-placeholder': { color: 'var(--ed-gutter-ink)' },
  '.cm-tooltip': {
    border: '1px solid var(--ed-border)',
    backgroundColor: 'var(--ed-popup-bg)',
    color: 'var(--ed-ink)',
    borderRadius: '10px',
    boxShadow: '0 10px 30px rgba(20, 20, 30, .18)',
    overflow: 'hidden',
  },
  '.cm-tooltip-autocomplete > ul': { fontFamily: 'inherit', maxHeight: '15rem' },
  '.cm-tooltip-autocomplete > ul > li': { padding: '3px 10px', display: 'flex', alignItems: 'baseline', gap: '10px' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--ed-selected-row)', color: 'var(--ed-ink)' },
  '.cm-completionDetail': { marginLeft: 'auto', fontStyle: 'normal', color: 'var(--ed-gutter-ink)', fontSize: '.78em' },
  '.cm-completionMatchedText': { textDecoration: 'none', fontWeight: '700', color: 'var(--ed-accent)' },
  '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy var(--ed-error)', textUnderlineOffset: '3px' },
  '.cm-foldPlaceholder': { backgroundColor: 'var(--ed-selected-row)', border: 'none', color: 'var(--ed-gutter-ink)' },
})

export type StaffScriptExtensionOptions = {
  getMode: () => InputMode
  onRender: () => void
  placeholder?: string
}

export function createStaffScriptExtensions({ getMode, onRender, placeholder }: StaffScriptExtensionOptions): Extension[] {
  return [
    lineNumbers(),
    highlightActiveLineGutter(),
    foldGutter({ openText: '⌄', closedText: '›' }),
    lintGutter(),
    history(),
    drawSelection(),
    EditorState.allowMultipleSelections.of(true),
    bracketMatching(),
    closeBrackets(),
    EditorView.lineWrapping,
    highlightActiveLine(),
    blockFolding,
    autocompletion({
      override: [staffScriptCompletionSource(getMode)],
      activateOnTyping: true,
      icons: false,
      maxRenderedOptions: 10,
    }),
    keymap.of([
      { key: 'Mod-Enter', run: () => { onRender(); return true }, preventDefault: true },
      { key: 'Mod-/', run: toggleLineComment },
      { key: 'Shift-Alt-a', run: toggleBlockComment },
      ...closeBracketsKeymap,
      ...completionKeymap,
      ...historyKeymap,
      ...foldKeymap,
      ...defaultKeymap,
      indentWithTab,
    ]),
    EditorState.languageData.of(() => [{ commentTokens: { line: '//', block: { open: '/*', close: '*/' } }, closeBrackets: { brackets: ['(', '[', '{', '"'] } }]),
    staffScriptHighlighter,
    editorTheme,
    EditorView.contentAttributes.of({ 'aria-label': 'StaffScript source', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
    ...(placeholder ? [placeholderExtension(placeholder)] : []),
  ]
}
