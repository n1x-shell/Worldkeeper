/** Long text in the GM app: the Markdown editor (components/editor), used like a text area. */
import { lazy, Suspense, useContext, useRef, type KeyboardEvent } from 'react';
import { FieldLabel } from './inputs';

// The editor (CodeMirror and its Markdown support) loads on first use, so the app's first page stays quick.
const MarkdownEditor = lazy(() => import('../editor/MarkdownEditor').then((m) => ({ default: m.MarkdownEditor })));

type TextChange = { target: { value: string }; currentTarget: { value: string } };

/**
 * The editor (CodeMirror 6) with a text area's props, so every page's long text gets highlighting, shortcuts and `@`
 * record links. `full` adds the toolbar, Write/Preview/Split, the outline and full screen, for records, scenes,
 * recaps, notes and handouts. `links={false}` turns record links off. `onKeyDown` sees keys before the editor does,
 * so a page's own shortcut (Ctrl+Enter to save) still works. Until the editor has loaded, a plain text area stands in.
 */
export function AutoTextarea(props: {
  value?: string | number | readonly string[];
  onChange?: (e: TextChange) => void;
  onBlur?: () => void;
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
  placeholder?: string;
  minRows?: number;
  links?: boolean;
  full?: boolean;
  className?: string;
  autoFocus?: boolean;
  'aria-label'?: string;
  /** The full editor's view when it opens: Write, Split or Preview. */
  startMode?: 'write' | 'split' | 'preview';
  /** Offer the full editor's Write / Split / Preview (default on); off where the page has its own preview. */
  views?: boolean;
  /** Show the full editor's outline of headings at first (default on). */
  outline?: boolean;
}) {
  const { value = '', onChange, onBlur, onKeyDown, placeholder, minRows = 3, links = true, full = false, className = '', autoFocus } = props;
  const text = String(value ?? '');
  // Its name for a screen reader: the one given, the field it sits in, or what its empty state says.
  const field = useContext(FieldLabel);
  const name = props['aria-label'] ?? field ?? placeholder ?? undefined;
  const change = (v: string) => onChange?.({ target: { value: v }, currentTarget: { value: v } });
  // Typing in the plain box while the editor loads: the editor takes the focus and the cursor over, so the next
  // keys land in it rather than nowhere (1.1.18).
  const typing = useRef<number | null>(null);
  const fallback = (
    <textarea
      className="input w-full leading-relaxed"
      rows={minRows}
      value={text}
      placeholder={placeholder}
      aria-label={name}
      onChange={(e) => {
        typing.current = e.target.selectionStart;
        change(e.target.value);
      }}
      onFocus={(e) => (typing.current = e.target.selectionStart)}
      onSelect={(e) => (typing.current = e.currentTarget.selectionStart)}
      onBlur={() => {
        typing.current = null;
        onBlur?.();
      }}
    />
  );
  return (
    <div
      onKeyDownCapture={
        onKeyDown
          ? (e) => {
              onKeyDown(e);
              if (e.defaultPrevented) e.stopPropagation();
            }
          : undefined
      }
    >
      <Suspense fallback={fallback}>
        <MarkdownEditor
          value={text}
          onChange={change}
          onBlur={onBlur}
          placeholder={placeholder}
          minRows={minRows}
          links={links}
          full={full}
          label={name}
          autoFocus={autoFocus}
          takeOver={typing.current}
          startMode={props.startMode}
          views={props.views}
          outline={props.outline}
          className={className.replace(/\b(input|font-mono|font-sans|text-sm|text-\[\d+px\]|min-h-\d+)\b/g, '').trim()}
        />
      </Suspense>
    </div>
  );
}
