/**
 * A page's own panel in the inspector (docs/DESIGN_OVERHAUL.md §4.4): e.g. the record page's links, mentions and
 * revisions. While the inspector is docked beside the page, the panel shows there (as "This page"); otherwise the
 * page shows it inline. On windows wide enough that the page keeps its two columns beside it (AUTO_OPEN_WIDTH and up),
 * the inspector opens by itself on such pages, unless the GM closed it there before; leaving the page closes it again
 * when nothing was peeked or pinned meanwhile (1.1.23, codex-1).
 *
 *   const inspector = useInspectorPanel('Record details');
 *   ...
 *   {inspector.render(<Details />)}            // portals into the inspector, or renders in place
 */
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePeek } from './context';

const AUTO = 'wk.inspector.auto';
/**
 * The narrowest window the inspector opens by itself in. A record needs 840px for its side column; with the sidebar
 * open and the inspector docked (360px), that is a window of about 1500px. Below it the record would fall to one
 * column, with its stat block, battle map and pictures under all the text (at 1440, the commonest laptop width).
 */
export const AUTO_OPEN_WIDTH = 1500;
export const autoOpenOff = () => {
  try {
    return localStorage.getItem(AUTO) === 'off';
  } catch {
    return false;
  }
};
export const setAutoOpen = (on: boolean) => {
  try {
    localStorage.setItem(AUTO, on ? 'on' : 'off');
  } catch {
    /* preference only */
  }
};

export function useInspectorPanel(title: string | null) {
  const p = usePeek();
  const setTitle = p?.setPanelTitle;
  useEffect(() => {
    if (!setTitle || !title) return;
    setTitle(title);
    return () => setTitle(null);
  }, [setTitle, title]);
  // Open on wide screens, showing this page's panel.
  const open = p?.setInspectorOpen;
  const setTab = p?.setTab;
  const closeAuto = p?.closeAutoOpened;
  useEffect(() => {
    if (!title || !open || !setTab || autoOpenOff() || !window.matchMedia?.(`(min-width: ${AUTO_OPEN_WIDTH}px)`).matches) return;
    open(true);
    setTab('page');
    // Leaving the page: an inspector it opened by itself, with nothing peeked or pinned since, closes again.
    return () => closeAuto?.();
    // Only when the page first shows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title]);
  const target = p && p.inspectorOpen && p.docked && p.panel?.el ? p.panel.el : null;
  return {
    /** True while the panel shows in the inspector (so the page can drop its inline copy). */
    inInspector: !!target && p?.tab === 'page',
    render: (node: ReactNode) => (target ? createPortal(node, target) : node),
  };
}
