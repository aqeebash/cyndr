import type { Snippet } from './snippets';

export type EditorState = { mode: 'new' } | { mode: 'edit'; snippet: Snippet } | null;
