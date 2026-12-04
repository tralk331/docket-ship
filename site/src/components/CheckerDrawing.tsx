import { For } from 'solid-js';
import { Label } from '@docket-ship/ui';

import { BlockCell, FRAME, ROW, SheetBlock, SheetHead, SheetTitle, rowMiddle } from './Sheet';

// A broken leader: T-0031 says it is blocked by T-0029, which the repo does
// not have. The leader runs in the markup pen to a dashed outline where the
// sheet would be, and the output under it is what `docket-ship check` (the
// current release) prints for exactly this doc set.

/** Where the `blocked_by` cell's middle is, from the ticket's top. */
const BLOCKED_Y = rowMiddle(['head', 'title'], 'block');
/** The missing sheet's top, so that its head lines up with that cell. */
const MISSING_TOP = BLOCKED_Y - FRAME - ROW.head / 2;

const OUTPUT = [
  { text: '$ docket-ship check' },
  {
    text: "docs/work/T-0031-build-order-flow-v1.md:1: error: 'blocked_by' lists T-0029, which is not a known ticket",
    trouble: true,
  },
  { text: 'docket-ship: 1 error, 0 warnings in 3 docs' },
];

export default function CheckerDrawing() {
  return (
    <figure aria-label="Ticket T-0031 is blocked by T-0029, which does not exist, and the checker reports it.">
      <div class="flex flex-col sm:flex-row sm:items-start">
        <div
          role="group"
          aria-label="Ticket T-0031"
          class="border-[1.5px] border-graphite bg-sheet sm:w-[17rem] sm:shrink-0"
        >
          <SheetHead kind="Ticket" id="T-0031" />
          <SheetTitle title="Build order flow v1" />
          <SheetBlock cols={2}>
            <BlockCell label="Status">open</BlockCell>
            <BlockCell label="Blocked by">
              <span class="font-mono text-xs text-revision">T-0029</span>
            </BlockCell>
          </SheetBlock>
        </div>
        <div
          aria-hidden="true"
          class="ml-auto mr-10 h-10 w-0 border-l-[1.5px] border-dashed border-revision sm:mx-0 sm:mt-(--y) sm:h-0 sm:w-auto sm:min-w-10 sm:flex-1 sm:border-l-0 sm:border-t-[1.5px]"
          style={{ '--y': `${BLOCKED_Y - 0.75}px` }}
        />
        <div
          role="group"
          aria-label="T-0029, not in this repo"
          class="border-[1.5px] border-dashed border-revision sm:mt-(--y) sm:w-[11rem] sm:shrink-0"
          style={{ '--y': `${MISSING_TOP}px` }}
        >
          <div class="flex h-9 items-center justify-between gap-3 px-3">
            <Label>Ticket</Label>
            <span class="font-mono text-xs text-revision">T-0029</span>
          </div>
          <p class="px-3 pb-3 text-sm text-graphite-soft">Not in this repo.</p>
        </div>
      </div>
      <pre class="mt-6 whitespace-pre-wrap break-words border border-titleblock bg-film px-4 py-3 font-mono text-xs leading-relaxed">
        <code>
          <For each={OUTPUT}>
            {(line) => (
              <span class={line.trouble ? 'text-revision' : undefined}>
                {line.text}
                {'\n'}
              </span>
            )}
          </For>
        </code>
      </pre>
    </figure>
  );
}
