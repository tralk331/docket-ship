import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { createMemo, For, Show } from 'solid-js';
import { Cell, ColumnHead, Frame, Label, PageHead, TitleBlock } from '@docket-ship/ui';

import Filters, { useFilters, type FilterDef } from '../components/Filters';
import Masthead from '../components/Masthead';
import { ChangeLine, NoRepos, plural, readMeta } from '../components/parts';
import TicketRow, { TICKET_GRID_WIDE } from '../components/TicketRow';
import { numberInOrder } from '../lib/changes';
import { ticketsHref } from '../lib/links';
import {
  byPriority,
  docIndex,
  heldBy,
  liveTickets,
  matchTicket,
  ticketFacets,
  UNASSIGNED,
  type TicketFilters,
} from '../lib/model';
import type { Doc, Priority } from '../lib/overview-types';
import { getRegister } from '../lib/register';
import { changeLabel, createChangeMarks } from '../lib/use-changes';

export const route = {
  preload: () => void getRegister(),
} satisfies RouteDefinition;

const FILTER_NAMES = ['project', 'status', 'spec', 'assignee', 'priority', 'label'] as const;
const BANDS: { priority: Priority; label: string }[] = [
  { priority: 'urgent', label: 'Urgent' },
  { priority: 'high', label: 'High priority' },
  { priority: 'normal', label: 'Normal priority' },
  { priority: 'low', label: 'Low priority' },
];

const opts = (xs: string[]) => xs.map((x) => ({ value: x, label: x }));

export default function Tickets() {
  const register = createMemo(() => getRegister());
  const { values, set } = useFilters(FILTER_NAMES);
  const filters = (): TicketFilters => values();

  const all = createMemo(() => liveTickets(register()));
  const indexes = createMemo(() => new Map(register().repos.map((r) => [r.name, docIndex(r)])));
  const indexOf = (t: Doc) => indexes().get(t.repo) ?? new Map<string, Doc>();
  const shown = createMemo(() => all().filter((t) => matchTicket(t, filters())).sort(byPriority));
  const bands = createMemo(() =>
    BANDS.map((b) => ({ ...b, tickets: shown().filter((t) => t.priority === b.priority) })).filter(
      (b) => b.tickets.length,
    ),
  );

  const marks = createChangeMarks(() => register().repos);
  const delta = createMemo(() =>
    numberInOrder(
      shown().map((t) => `${t.repo}/${t.id}`),
      marks.changed(),
    ),
  );

  const defs = createMemo<FilterDef[]>(() => {
    // Specs, people and labels of the chosen project only.
    const scope = all().filter((t) => !filters().project || t.repo === filters().project);
    const facets = ticketFacets(scope);
    const assignees = opts(facets.assignees);
    if (facets.hasUnassigned) assignees.unshift({ value: UNASSIGNED, label: 'Unassigned' });
    const defs: FilterDef[] = [];
    if (register().repos.length > 1) {
      defs.push({ name: 'project', label: 'Project', options: opts(register().repos.map((r) => r.name)) });
    }
    defs.push(
      { name: 'status', label: 'Status', options: opts(['open', 'doing']), any: 'Open or doing' },
      { name: 'priority', label: 'Priority', options: opts(['urgent', 'high', 'normal', 'low']) },
      { name: 'spec', label: 'Spec', options: opts(facets.specs) },
      { name: 'assignee', label: 'Assignee', options: assignees, any: 'Anyone' },
      { name: 'label', label: 'Label', options: opts(facets.labels) },
    );
    return defs;
  });

  const held = () => shown().filter((t) => heldBy(t, indexOf(t)).length).length;
  const filtered = () => Object.keys(values()).length > 0;

  return (
    <>
      <Title>Tickets · docket-ship</Title>
      <Masthead current="Tickets" meta={readMeta(register().repos.length, register().intervalMinutes)} />
      <main class="px-5 pb-12 pt-6 md:px-8">
        <PageHead title="Tickets" meta={readMeta(register().repos.length, register().intervalMinutes)}>
          <span>
            {filtered()
              ? `${shown().length} of ${plural(all().length, 'open ticket')}`
              : `${plural(all().length, 'open ticket')} across ${plural(register().repos.length, 'project')}`}
            , by priority
          </span>
          <Show when={marks.mode() === 'visit'}>
            <ChangeLine n={delta().size} text={changeLabel('visit', delta().size)} />
          </Show>
        </PageHead>

        <Show
          when={register().repos.length && !register().configError}
          fallback={<NoRepos message={register().configError?.message ?? 'The config lists no repositories.'} access={register().access} />}
        >
          <Frame labelledby="tickets-list" class="max-w-6xl">
            <h2 id="tickets-list" class="sr-only">
              Open tickets
            </h2>
            <Filters action={ticketsHref()} filters={defs()} values={values()} onChange={set} />
            <TitleBlock class="grid-cols-2 border-b-[1.5px] border-graphite sm:grid-cols-4">
              <Cell label={filtered() ? 'Shown' : 'Open'} count>
                {shown().length}
              </Cell>
              <Cell label="Doing" count>
                {shown().filter((t) => t.status === 'doing').length}
              </Cell>
              <Cell label="Blocked" count trouble={held() > 0}>
                {held()}
              </Cell>
              <Cell label="Unassigned" count>
                {shown().filter((t) => !t.assignee).length}
              </Cell>
            </TitleBlock>

            <Show
              when={shown().length}
              fallback={
                <p class="px-3 py-6 text-sm text-graphite-soft">
                  <Show when={filtered()} fallback="No open tickets in any project.">
                    No open tickets match these filters.{' '}
                    <a href={ticketsHref()} class="text-register underline">
                      Clear filters
                    </a>
                  </Show>
                </p>
              }
            >
              <ColumnHead class={`grid ${TICKET_GRID_WIDE}`}>
                <Label>Ticket</Label>
                <Label>Title</Label>
                <Label class="hidden md:block">Project</Label>
                <Label class="hidden md:block">Assignee</Label>
              </ColumnHead>
              <For each={bands()}>
                {(band) => (
                  <section aria-labelledby={`band-${band.priority}`}>
                    <h3
                      id={`band-${band.priority}`}
                      class="flex items-baseline gap-2 border-b border-rule px-3 pb-1 pt-3"
                    >
                      <Label class={band.priority === 'urgent' ? 'text-revision!' : undefined}>{band.label}</Label>
                      <span class="text-xs text-graphite-soft">{band.tickets.length}</span>
                    </h3>
                    <ol>
                      <For each={band.tickets}>
                        {(t) => <TicketRow ticket={t} index={indexOf(t)} delta={delta().get(`${t.repo}/${t.id}`)} wide />}
                      </For>
                    </ol>
                  </section>
                )}
              </For>
            </Show>
          </Frame>
        </Show>
      </main>
    </>
  );
}
