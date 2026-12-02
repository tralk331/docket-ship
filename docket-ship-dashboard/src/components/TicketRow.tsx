// One live ticket as a register row, shared by the Tickets and Project
// views: id, title, and a meta line with status, priority, who, what it
// implements, its labels and what holds it.
import { For, Show } from 'solid-js';

import { projectHref, ticketsHref } from '../lib/links';
import { holds, type Hold } from '../lib/model';
import type { Doc } from '../lib/overview-types';
import { Changed, DocLink, DocLinks, PriorityTag, RowId } from './parts';

/** "held by T-0012 Title, itself held by T-0009" */
export function HoldChain(props: { repo: string; hold: Hold; has: (id: string) => boolean; bare?: boolean }) {
  return (
    <span class="text-revision">
      {props.bare ? '' : 'held by '}
      <DocLink repo={props.repo} id={props.hold.id} exists={props.has(props.hold.id)} class="text-revision!" />
      <Show when={props.hold.title} fallback={<span> (not in this repository)</span>}>
        {(title) => <span class="text-graphite-soft"> {title()}</span>}
      </Show>
      <For each={props.hold.waitsOn}>
        {(id) => (
          <>
            , itself held by <DocLink repo={props.repo} id={id} exists={props.has(id)} class="text-revision!" />
          </>
        )}
      </For>
    </span>
  );
}

export function Labels(props: { labels: string[] }) {
  return (
    <For each={props.labels}>
      {(label) => (
        <a
          href={ticketsHref({ label })}
          class="border border-rule px-1 text-[0.6875rem] leading-4 text-graphite-soft no-underline hover:border-graphite hover:text-graphite"
        >
          {label}
        </a>
      )}
    </For>
  );
}

/** The grid both views lay ticket rows on; `wide` adds Project and Assignee columns at md. */
export const TICKET_GRID = 'grid-cols-[5.25rem_minmax(0,1fr)]';
export const TICKET_GRID_WIDE = 'grid-cols-[5.25rem_minmax(0,1fr)] md:grid-cols-[5.25rem_minmax(0,1fr)_9rem_8rem]';

export default function TicketRow(props: {
  ticket: Doc;
  index: Map<string, Doc>;
  delta?: number;
  /** Show the project and assignee as columns from md up (the cross-project list). */
  wide?: boolean;
}) {
  const t = () => props.ticket;
  const has = (id: string) => props.index.has(id);
  const chain = () => holds(t(), props.index);
  return (
    <li
      class={[
        'grid items-baseline gap-x-3 border-b border-titleblock px-3 py-1.5 text-[0.8125rem]',
        props.wide ? TICKET_GRID_WIDE : TICKET_GRID,
        { 'revision-cloud': props.delta !== undefined },
      ]}
    >
      <RowId delta={props.delta}>
        <DocLink repo={t().repo} id={t().id} />
      </RowId>
      <span class="flex min-w-0 flex-col">
        <span>
          {t().title}
          <Show when={props.delta}>
            <Changed />
          </Show>
        </span>
        <span class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-graphite-soft">
          <Show when={t().status === 'doing'}>
            <span class="font-semibold text-register">doing</span>
          </Show>
          <Show when={!props.wide}>
            <PriorityTag priority={t().priority} />
          </Show>
          <span class={['contents', props.wide && 'md:hidden']}>
            <Show when={props.wide}>
              <a href={projectHref(t().repo)} class="text-graphite-soft underline decoration-rule">
                {t().repo}
              </a>
            </Show>
            <Show when={t().assignee}>{(who) => <span>@{who()}</span>}</Show>
          </span>
          <Show when={t().specs.length}>
            <span>
              for <DocLinks repo={t().repo} ids={t().specs} has={has} />
            </span>
          </Show>
          <Labels labels={t().labels} />
        </span>
        <For each={chain()}>
          {(hold) => (
            <span class="mt-0.5 text-xs">
              <HoldChain repo={t().repo} hold={hold} has={has} />
            </span>
          )}
        </For>
      </span>
      <Show when={props.wide}>
        <span class="hidden truncate text-xs md:block">
          <a href={projectHref(t().repo)} class="text-graphite underline decoration-rule">
            {t().repo}
          </a>
        </span>
        <span class="hidden truncate text-xs md:block">
          <Show when={t().assignee} fallback={<span class="text-graphite-soft">unassigned</span>}>
            {(who) => <span>@{who()}</span>}
          </Show>
        </span>
      </Show>
    </li>
  );
}
