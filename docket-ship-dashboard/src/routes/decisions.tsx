import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { createMemo, For, Show } from 'solid-js';
import { Cell, ColumnHead, Frame, Label, PageHead, TitleBlock } from '@docket-ship/ui';

import Filters, { useFilters, type FilterDef } from '../components/Filters';
import Masthead from '../components/Masthead';
import { ChangeLine, Changed, DocLink, DocLinks, NoRepos, RowId, plural, readMeta } from '../components/parts';
import { numberInOrder } from '../lib/changes';
import { decisionsHref, projectHref } from '../lib/links';
import { byNewest, docIndex } from '../lib/model';
import type { Doc } from '../lib/overview-types';
import { getRegister } from '../lib/register';
import { changeLabel, createChangeMarks } from '../lib/use-changes';

export const route = {
  preload: () => void getRegister(),
} satisfies RouteDefinition;

const FILTER_NAMES = ['project', 'status'] as const;
const STATUSES = ['accepted', 'proposed', 'rejected', 'superseded'];
const GRID = 'grid-cols-[5.25rem_minmax(0,1fr)] md:grid-cols-[5.25rem_minmax(0,1fr)_9rem_4.5rem]';

/** "December 2026" from a YYYY-MM-DD or YYYY-MM date, "2026" from a year; the same on server and browser. */
function monthOf(date: string | null): string {
  if (!date) return 'Undated';
  const [y, m] = date.split('-').map(Number);
  if (!y) return 'Undated';
  if (!m) return String(y);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export default function Decisions() {
  const register = createMemo(() => getRegister());
  const { values, set } = useFilters(FILTER_NAMES);

  const all = createMemo(() => register().repos.flatMap((r) => r.docs.filter((d) => d.type === 'decision')));
  const indexes = createMemo(() => new Map(register().repos.map((r) => [r.name, docIndex(r)])));
  const has = (d: Doc) => (id: string) => indexes().get(d.repo)?.has(id) ?? false;
  const shown = createMemo(() =>
    all()
      .filter((d) => (!values().project || d.repo === values().project) && (!values().status || d.status === values().status))
      .sort(byNewest),
  );
  const months = createMemo(() => {
    const groups: { month: string; decisions: Doc[] }[] = [];
    for (const d of shown()) {
      const month = monthOf(d.date);
      const last = groups.at(-1);
      if (last?.month === month) last.decisions.push(d);
      else groups.push({ month, decisions: [d] });
    }
    return groups;
  });
  const recent = createMemo(() => new Set(register().repos.flatMap((r) => r.recent.map((id) => `${r.name}/${id}`))));

  const marks = createChangeMarks(() => register().repos);
  const delta = createMemo(() =>
    numberInOrder(
      shown().map((d) => `${d.repo}/${d.id}`),
      marks.changed(),
    ),
  );

  const defs = createMemo<FilterDef[]>(() => {
    const defs: FilterDef[] = [];
    if (register().repos.length > 1) {
      defs.push({
        name: 'project',
        label: 'Project',
        options: register().repos.map((r) => ({ value: r.name, label: r.name })),
      });
    }
    defs.push({ name: 'status', label: 'Status', options: STATUSES.map((s) => ({ value: s, label: s })) });
    return defs;
  });
  const filtered = () => Object.keys(values()).length > 0;
  const meta = () => readMeta(register().repos.length, register().intervalMinutes);

  return (
    <>
      <Title>Decisions · docket-ship</Title>
      <Masthead current="Decisions" meta={meta()} />
      <main class="px-5 pb-12 pt-6 md:px-8">
        <PageHead title="Decisions" meta={meta()}>
          <span>
            {filtered()
              ? `${shown().length} of ${plural(all().length, 'decision')}`
              : `${plural(all().length, 'decision')} across ${plural(register().repos.length, 'project')}`}
            , newest first
          </span>
          <ChangeLine n={delta().size} text={changeLabel(marks.mode(), delta().size)} />
        </PageHead>

        <Show
          when={register().repos.length && !register().configError}
          fallback={<NoRepos message={register().configError?.message ?? 'The config lists no repositories.'} access={register().access} />}
        >
          <Frame labelledby="decisions-list" class="max-w-6xl">
            <h2 id="decisions-list" class="sr-only">
              Decisions
            </h2>
            <Filters action={decisionsHref()} filters={defs()} values={values()} onChange={set} />
            <TitleBlock class="grid-cols-2 border-b-[1.5px] border-graphite sm:grid-cols-4">
              <Cell label={filtered() ? 'Shown' : 'Decisions'} count>
                {shown().length}
              </Cell>
              <Cell label="Last 7 days" count>
                {shown().filter((d) => recent().has(`${d.repo}/${d.id}`)).length}
              </Cell>
              <Cell label="Proposed" count>
                {shown().filter((d) => d.status === 'proposed').length}
              </Cell>
              <Cell label="Superseded" count>
                {shown().filter((d) => d.status === 'superseded').length}
              </Cell>
            </TitleBlock>

            <Show
              when={shown().length}
              fallback={
                <p class="px-3 py-6 text-sm text-graphite-soft">
                  <Show when={filtered()} fallback="No decisions recorded in any project yet.">
                    No decisions match these filters.{' '}
                    <a href={decisionsHref()} class="text-register underline">
                      Clear filters
                    </a>
                  </Show>
                </p>
              }
            >
              <ColumnHead class={`grid ${GRID}`}>
                <Label>Rev</Label>
                <Label>Decision</Label>
                <Label class="hidden md:block">Project</Label>
                <Label class="hidden md:block">Date</Label>
              </ColumnHead>
              <For each={months()}>
                {(group, i) => (
                  <section aria-labelledby={`month-${i()}`}>
                    <h3 id={`month-${i()}`} class="border-b border-rule px-3 pb-1 pt-3">
                      <Label>{group.month}</Label>
                    </h3>
                    <ol>
                      <For each={group.decisions}>
                        {(d) => (
                          <DecisionRow decision={d} delta={delta().get(`${d.repo}/${d.id}`)} has={has(d)} />
                        )}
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

function DecisionRow(props: { decision: Doc; delta?: number; has: (id: string) => boolean }) {
  const d = () => props.decision;
  const retired = () => d().status === 'superseded' || d().status === 'rejected';
  return (
    <li
      class={[
        'grid items-baseline gap-x-3 border-b border-titleblock px-3 py-2 text-[0.8125rem]',
        GRID,
        { 'revision-cloud': props.delta !== undefined },
      ]}
    >
      <RowId delta={props.delta}>
        <DocLink repo={d().repo} id={d().id} />
      </RowId>
      <span class="flex min-w-0 flex-col">
        <span class={retired() ? 'text-graphite-soft' : undefined}>
          {d().title}
          <Show when={d().status !== 'accepted'}>
            <span class="ml-1.5 text-xs text-graphite-soft">
              ({d().status})
            </span>
          </Show>
          <Show when={props.delta}>
            <Changed />
          </Show>
        </span>
        <Show when={d().summary}>
          {(summary) => <span class="mt-0.5 max-w-[72ch] text-xs text-graphite-soft">{summary()}</span>}
        </Show>
        <span class="mt-0.5 flex flex-wrap gap-x-3 text-xs text-graphite-soft">
          <span class="md:hidden">
            <a href={projectHref(d().repo)} class="text-graphite-soft underline decoration-rule">
              {d().repo}
            </a>
            <Show when={d().dateLabel}> · {d().dateLabel}</Show>
          </span>
          <Show when={d().supersededBy}>
            {(by) => (
              <span>
                superseded by <DocLink repo={d().repo} id={by()} exists={props.has(by())} />
              </span>
            )}
          </Show>
          <Show when={d().supersedes.length}>
            <span>
              supersedes <DocLinks repo={d().repo} ids={d().supersedes} has={props.has} />
            </span>
          </Show>
          <Show when={d().affects.length}>
            <span>
              affects <DocLinks repo={d().repo} ids={d().affects} has={props.has} />
            </span>
          </Show>
        </span>
      </span>
      <span class="hidden truncate text-xs md:block">
        <a href={projectHref(d().repo)} class="text-graphite underline decoration-rule">
          {d().repo}
        </a>
      </span>
      <span class="hidden whitespace-nowrap text-xs text-graphite-soft md:block">{d().dateLabel ?? '–'}</span>
    </li>
  );
}
