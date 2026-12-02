// The revision-cloud state for a page: which docs changed since this
// browser's last visit (or, on a first visit, decisions of the last 7 days).
// The baseline is read in the browser after hydration; the server renders the
// 7-day marks.
import { createEffect, createMemo, createSignal } from 'solid-js';

import { changedKeys, snapshotOf, takeBaseline, type Seen, type Tracked } from './changes';

export function createChangeMarks(repos: () => Tracked[]) {
  const [baseline, setBaseline] = createSignal<Seen | null>(null);
  createEffect(
    () => repos(),
    (current) => {
      setBaseline(takeBaseline(snapshotOf(current)));
    },
  );
  const changed = createMemo(() => changedKeys(repos(), baseline()));
  return {
    changed,
    mode: () => (baseline() ? 'visit' : 'recent') as 'visit' | 'recent',
  };
}

/** "3 changes since your last visit" and friends, for a page heading. */
export function changeLabel(mode: 'visit' | 'recent', n: number, noun = 'change'): string {
  if (mode === 'visit') {
    return n ? `${n} ${noun}${n === 1 ? '' : 's'} since your last visit` : 'No changes since your last visit';
  }
  return n ? `${n} decided in the last 7 days` : 'Nothing decided in the last 7 days';
}
