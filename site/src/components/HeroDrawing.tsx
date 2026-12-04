import { For } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { Label } from '@docket-ship/ui';

import { Balloon, BlockCell, FRAME, ROW, SheetBlock, SheetHead, SheetLine, SheetTitle, rowMiddle } from './Sheet';

// The hero's general arrangement drawing: the orders spec, the decision it
// cites and the ticket that builds it, joined by leaders at their ids. From
// `lg` up the sheets sit at fixed places and the leaders run across the gap
// between the spec and the right-hand column; below that they stack, joined
// by short vertical leaders. The doc set is real: `docket-ship check` passes
// on it (CHECKED below is its output).

const SPEC_W = 380;
const SIDE_W = 300;
const GAP = 28;

const SPEC_H = 2 * FRAME + ROW.head + ROW.title + 3 * ROW.line + ROW.block;
const SIDE_H = 2 * FRAME + ROW.head + ROW.title + ROW.block;
const DECISION_TOP = 24;
const TICKET_TOP = 236;
const CHECK_TOP = SPEC_H + GAP;
const NOTES_TOP = TICKET_TOP + SIDE_H + GAP;
const HEIGHT = NOTES_TOP + 2 * FRAME + ROW.head + 2 * ROW.line;

/** Leader 1: the spec's citation of D-0014, up to the decision's head. */
const CITE_Y = rowMiddle(['head', 'title'], 'line');
const DECISION_Y = DECISION_TOP + rowMiddle([], 'head');
/** Leader 2: the ticket's `specs` cell, up to the spec's id cell. */
const SPEC_ID_Y = rowMiddle(['head', 'title', 'line', 'line', 'line'], 'block');
const TICKET_SPECS_Y = TICKET_TOP + rowMiddle(['head', 'title'], 'block');

const CHECKED = `$ docket-ship check
docket-ship: 0 errors, 0 warnings in 3 docs`;

const REF =
  'font-mono text-xs text-register underline decoration-register/40 underline-offset-2 hover:decoration-current';

/** Where a sheet sits from `lg` up: top, and left or right. */
function at(top: number, side: 'left' | 'right', width: number): JSX.CSSProperties {
  return { '--sheet-top': `${top}px`, '--sheet-w': `${width}px`, [`--sheet-${side}`]: '0px' };
}
const PLACED = 'lg:absolute lg:top-(--sheet-top) lg:w-(--sheet-w)';

interface LeaderShape {
  n: number;
  /** The run's box across the gap, in px from the drawing's top. */
  top: number;
  height: number;
  rise: 'up' | 'down';
  /** The end the leader is drawn from; the dot marks the other, its target. */
  from: 'left' | 'right';
  dot: { left: string; top: string };
  delay?: number;
}

/** The leader from y `leftY` at the spec's edge to y `rightY` at the right-hand column's. */
function leader(n: number, leftY: number, rightY: number, from: 'left' | 'right', delay?: number): LeaderShape {
  const rise = rightY < leftY ? 'up' : 'down';
  // The box is 1.5px taller than the run, so each end's line is 0.75px in.
  const high = '0.75px';
  const low = 'calc(100% - 0.75px)';
  const dot =
    from === 'left'
      ? { left: '100%', top: rise === 'up' ? high : low }
      : { left: '0', top: rise === 'up' ? low : high };
  return { n, top: Math.min(leftY, rightY) - 0.75, height: Math.abs(rightY - leftY) + 1.5, rise, from, dot, delay };
}

const LEADERS = [leader(1, CITE_Y, DECISION_Y, 'left'), leader(2, SPEC_ID_Y, TICKET_SPECS_Y, 'right', 200)];

function Leader(props: { shape: LeaderShape }) {
  return (
    <div
      aria-hidden="true"
      class="leader hidden lg:block"
      data-leader={props.shape.n}
      data-rise={props.shape.rise}
      data-from={props.shape.from}
      style={{
        left: `${SPEC_W}px`,
        right: `${SIDE_W}px`,
        top: `${props.shape.top}px`,
        height: `${props.shape.height}px`,
        '--leader-delay': `${props.shape.delay ?? 0}ms`,
      }}
    >
      <span class="leader-dot" style={props.shape.dot} />
      <Balloon n={props.shape.n} class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
    </div>
  );
}

/** Below `lg`: a short vertical leader down from the sheet above, its target. */
function Connector(props: { n: number }) {
  return (
    <div aria-hidden="true" class="relative h-12 lg:hidden">
      <div class="absolute inset-y-0 right-10 w-0 text-graphite transition-colors duration-150" data-leader={props.n}>
        <span class="absolute inset-y-0 left-0 border-l-[1.5px] border-current" />
        <span class="leader-dot" style={{ left: '0.75px', top: '0' }} />
        <Balloon n={props.n} class="absolute left-[0.75px] top-1/2 -translate-x-1/2 -translate-y-1/2" />
      </div>
    </div>
  );
}

/** `still`: shown settled, as on a return to the page (no pull, no drawing). */
export default function HeroDrawing(props: { still?: boolean }) {
  return (
    <figure
      aria-label="A drawing of a doc set: the orders spec cites decision D-0014, and ticket T-0031 names the orders spec."
      data-still={props.still ? '' : undefined}
      class="drawing relative mx-auto w-full max-w-[30rem] lg:mx-0 lg:h-(--drawing-h) lg:max-w-none"
      style={{ '--drawing-h': `${HEIGHT}px`, '--drawer-travel': `${HEIGHT + 160}px` }}
    >
      <div
        role="group"
        aria-label="Decision D-0014"
        data-target="1"
        data-column="right"
        class={['border-[1.5px] border-graphite bg-sheet lg:right-(--sheet-right)', PLACED]}
        style={at(DECISION_TOP, 'right', SIDE_W)}
      >
        <SheetHead kind="Decision" id="D-0014" />
        <SheetTitle title="Orders take no payment in v1" sub="Context, Decision, Consequences" />
        <SheetBlock cols={2}>
          <BlockCell label="Status">accepted</BlockCell>
          <BlockCell label="Affects">
            <span class="font-mono text-xs">orders</span>
          </BlockCell>
        </SheetBlock>
      </div>

      <Connector n={1} />

      <div
        role="group"
        aria-label="Spec orders"
        data-target="2"
        data-column="left"
        class={['border-[1.5px] border-graphite bg-sheet lg:left-(--sheet-left)', PLACED]}
        style={at(0, 'left', SPEC_W)}
      >
        <SheetHead kind="Spec" id="docs/spec/orders.md" />
        <SheetTitle title="Orders" sub="How a customer places an order and what happens next" />
        <SheetLine
          label="Payment"
          cites={
            <a href="/docs/doc-model#decisions" data-ref="1" class={REF}>
              [D-0014]
            </a>
          }
        >
          Orders take no payment.
        </SheetLine>
        <SheetLine label="Placing">A customer orders from the cart.</SheetLine>
        <SheetLine label="Shipping">One parcel per order.</SheetLine>
        <SheetBlock cols={3}>
          <BlockCell label="Type">spec</BlockCell>
          <BlockCell label="Status">active</BlockCell>
          <BlockCell label="Id">
            <span class="font-mono text-xs">orders</span>
          </BlockCell>
        </SheetBlock>
      </div>

      <Connector n={2} />

      <div
        role="group"
        aria-label="Ticket T-0031"
        data-column="right"
        class={['border-[1.5px] border-graphite bg-sheet lg:right-(--sheet-right)', PLACED]}
        style={at(TICKET_TOP, 'right', SIDE_W)}
      >
        <SheetHead kind="Ticket" id="T-0031" />
        <SheetTitle title="Build order flow v1" sub="Done when, Outcome" />
        <SheetBlock cols={2}>
          <BlockCell label="Specs">
            <a href="/docs/doc-model#specs" data-ref="2" class={REF}>
              orders
            </a>
          </BlockCell>
          <BlockCell label="Status">open</BlockCell>
        </SheetBlock>
      </div>

      <For each={LEADERS}>{(shape) => <Leader shape={shape} />}</For>

      <div
        role="group"
        aria-label="Check"
        data-column="left"
        class={['mt-6 border-[1.5px] border-graphite bg-sheet lg:left-(--sheet-left) lg:mt-0', PLACED]}
        style={at(CHECK_TOP, 'left', SPEC_W)}
      >
        <div class="flex h-9 items-center border-b border-rule bg-titleblock px-3">
          <Label>Check</Label>
        </div>
        <pre tabindex="0" class="overflow-x-auto bg-film px-3 py-2.5 font-mono text-xs leading-relaxed">
          <code>{CHECKED}</code>
        </pre>
        <p class="border-t border-titleblock px-3 py-2 text-xs text-graphite-soft">
          The checker runs after every doc edit in Claude Code, and in CI.
        </p>
      </div>

      <div
        role="group"
        aria-label="Notes"
        data-column="right"
        class={['mt-6 border-[1.5px] border-graphite bg-sheet lg:right-(--sheet-right) lg:mt-0', PLACED]}
        style={at(NOTES_TOP, 'right', SIDE_W)}
      >
        <div class="flex h-9 items-center border-b border-rule bg-titleblock px-3">
          <Label>Notes</Label>
        </div>
        <ol>
          <li class="flex h-11 items-center gap-3 px-3 text-sm">
            <Balloon n={1} />
            The spec cites the decision.
          </li>
          <li class="flex h-11 items-center gap-3 border-t border-titleblock px-3 text-sm">
            <Balloon n={2} />
            The ticket names its spec.
          </li>
        </ol>
      </div>
    </figure>
  );
}
