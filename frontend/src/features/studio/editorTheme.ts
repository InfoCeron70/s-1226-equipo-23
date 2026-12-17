import { oneDark } from '@codemirror/theme-one-dark';
import { EditorView, Prec, type Extension } from '@uiw/react-codemirror';

const dawSurfaceOverride = Prec.highest(
  EditorView.theme(
    {
      '&': {
        height: '100%',
        backgroundColor: '#09090b',
        color: '#f4f4f5',
        fontSize: '14px',
      },
      '&.cm-focused': {
        outline: 'none',
      },
      '.cm-scroller': {
        overflow: 'auto',
        fontFamily:
          'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
        lineHeight: '1.65',
      },
      '.cm-content': {
        padding: '14px 0',
        caretColor: '#22d3ee',
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: '#22d3ee',
        borderLeftWidth: '2px',
      },
      '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
        {
          backgroundColor: 'rgba(168, 85, 247, 0.28)',
        },
      '.cm-gutters': {
        backgroundColor: '#09090b',
        color: '#a1a1aa',
        borderRight: '1px solid #27272a',
        minWidth: '46px',
      },
      '.cm-lineNumbers .cm-gutterElement': {
        padding: '0 10px 0 8px',
        fontSize: '12px',
      },
      '.cm-activeLine': {
        backgroundColor: 'rgba(34, 211, 238, 0.06)',
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'rgba(34, 211, 238, 0.12)',
        color: '#22d3ee',
        fontWeight: '600',
      },
      '&.cm-focused .cm-matchingBracket, &.cm-focused .cm-nonmatchingBracket': {
        backgroundColor: 'rgba(34, 211, 238, 0.2)',
        outline: '1px solid rgba(34, 211, 238, 0.45)',
      },
      '.cm-placeholder': {
        color: '#a1a1aa',
      },
    },
    { dark: true },
  ),
);

export const codeVibeEditorTheme: Extension = [oneDark, dawSurfaceOverride];
