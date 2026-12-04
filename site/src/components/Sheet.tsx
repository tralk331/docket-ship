// The parts of a drawn doc sheet. Every row has a fixed height, so the
// drawings can run their leader lines to a row's middle by arithmetic:
// see ROW and rowMiddle().
import type { JSX } from '@solidjs/web';
import { Label } from '@docket-ship/ui';

/** Row heights in px, borders included. The sheet's frame is FRAME thick. */
export const ROW = { head: 36, title: 64, line: 44, block: 56 } as const;
export const FRAME = 1.5;

/** The y of the middle of a sheet's row, from the sheet's top edge. */
export function rowMiddle(rows: (keyof typeof ROW)[], row: keyof typeof ROW): number {
  return FRAME + rows.reduce((y, r) => y + ROW[r], 0) + ROW[row] / 2;
}

/** The sheet's head band: the kind of doc, and its id or path. */
export function SheetHead(props: { kind: string; id: string }) {
  return (
    <div class="flex h-9 items-center justify-between gap-3 border-b border-rule bg-titleblock px-3">
      <Label>{props.kind}</Label>
      <span class="truncate font-mono text-xs text-graphite-soft">{props.id}</span>
    </div>
  );
}

export function SheetTitle(props: { title: string; sub?: string }) {
  return (
    <div class="flex h-16 flex-col justify-center px-3">
      <p class="truncate text-[1.0625rem] font-semibold leading-snug">{props.title}</p>
      {props.sub && <p class="truncate text-xs text-graphite-soft">{props.sub}</p>}
    </div>
  );
}

/** One line of a spec: its section, its text, and what it cites. */
export function SheetLine(props: { label: string; children: JSX.Element; cites?: JSX.Element }) {
  return (
    <div class="flex h-11 items-center gap-3 border-t border-titleblock px-3 text-sm">
      <span class="w-[4.25rem] shrink-0">
        <Label>{props.label}</Label>
      </span>
      <span class="min-w-0 flex-1 truncate">{props.children}</span>
      {props.cites}
    </div>
  );
}

/** The sheet's title block: header fields as ruled cells. */
export function SheetBlock(props: { children: JSX.Element; cols: 2 | 3 }) {
  return (
    <dl class={['grid h-14 gap-px border-t border-rule bg-rule', props.cols === 3 ? 'grid-cols-3' : 'grid-cols-2']}>
      {props.children}
    </dl>
  );
}

export function BlockCell(props: { label: string; children: JSX.Element }) {
  return (
    <div class="flex min-w-0 flex-col justify-center bg-sheet px-3">
      <dt>
        <Label>{props.label}</Label>
      </dt>
      <dd class="truncate text-sm font-medium">{props.children}</dd>
    </div>
  );
}

/** A numbered callout on a leader, or beside the note it numbers. */
export function Balloon(props: { n: number; class?: string }) {
  return (
    <span
      aria-hidden="true"
      class={[
        'inline-flex size-[1.375rem] shrink-0 items-center justify-center rounded-full border-[1.5px] border-current bg-sheet font-mono text-[0.6875rem] font-semibold',
        props.class,
      ]}
    >
      {props.n}
    </span>
  );
}
