import { For, Show } from 'solid-js';
import { Cell, Label, TitleBlock } from '@docket-ship/ui';

import type { Closed } from '../lib/changes';
import { projectHref, ticketsHref } from '../lib/links';
import type { Notice, Sheet } from '../lib/overview-types';
import { Changed, DocLink, PriorityTag, RepoNotes, RowId, plural } from './parts';

function SectionHead(props: { children: string; id: string }) {
  return (
    <h3 id={props.id} class="px-3 pb-1 pt-3">
      <Label>{props.children}</Label>
    </h3>
  );
}

function checkText(sheet: Sheet) {
  const { errors, warnings } = sheet.check;
  if (errors) return plural(errors, 'error');
  if (warnings) return plural(warnings, 'warning');
  return 'passes';
}

function NoticeMeta(props: { notice: Notice; repo: string }) {
  const n = () => props.notice;
  const has = () => n().priority !== 'normal' || n().status === 'doing' || n().assignee || n().heldBy.length;
  return (
    <Show when={has()}>
      <span class="mt-0.5 flex flex-wrap gap-x-2 text-xs text-graphite-soft">
        <PriorityTag priority={n().priority} />
        <Show when={n().status === 'doing'}>
          <span class="font-semibold text-register">doing</span>
        </Show>
        <Show when={n().assignee}>{(who) => <span>@{who()}</span>}</Show>
        <Show when={n().heldBy.length}>
          <span class="text-revision">
            held by{' '}
            <For each={n().heldBy}>
              {(id, i) => (
                <>
                  {i() > 0 ? ', ' : ''}
                  <DocLink repo={props.repo} id={id} class="text-revision!" />
                </>
              )}
            </For>
          </span>
        </Show>
      </span>
    </Show>
  );
}

export default function ProjectSheet(props: {
  sheet: Sheet;
  delta: (id: string) => number | undefined;
  closed: Closed[];
  /** Changed entries this sheet does not list. */
  hidden: { decisions: number; tickets: number };
}) {
  const s = () => props.sheet;
  const key = (id: string) => `${s().name}/${id}`;
  const slug = () => s().name.replace(/[^a-z0-9-]/gi, '-');
  const neverRead = () => s().readLabel === null;

  return (
    <section aria-labelledby={`sheet-${slug()}`} class="flex flex-col border-[1.5px] border-graphite bg-sheet">
      <div class="flex items-baseline justify-between gap-3 px-3 py-2.5">
        <h2 id={`sheet-${slug()}`} class="text-xl font-bold tracking-[-0.01em]">
          <a href={projectHref(s().name)} class="text-graphite no-underline hover:underline">
            {s().name}
          </a>
        </h2>
        <Show when={s().branch}>
          <span class="truncate font-mono text-xs text-graphite-soft">
            {s().branch}
            {s().commit ? ` · ${s().commit}` : ''}
          </span>
        </Show>
      </div>

      <TitleBlock class="grid-cols-3 border-y-[1.5px] border-graphite">
        <Cell label="Open" count>{neverRead() ? '–' : s().counts.open}</Cell>
        <Cell label="Doing" count>{neverRead() ? '–' : s().counts.doing}</Cell>
        <Cell label="Blocked" count trouble={s().counts.blocked > 0}>
          {neverRead() ? '–' : s().counts.blocked}
        </Cell>
        <Cell label="Check" trouble={s().check.errors > 0}>
          {neverRead() ? '–' : checkText(s())}
        </Cell>
        <Cell label="Read" trouble={!!s().failure}>
          {s().failure ? `failed ${s().failure!.at}` : (s().readLabel ?? '–')}
        </Cell>
        <Cell label="Latest rev">
          <Show when={s().latestRev} fallback="–">
            {(id) => <DocLink repo={s().name} id={id()} class="text-[0.8125rem]" />}
          </Show>
        </Cell>
      </TitleBlock>

      <RepoNotes failure={s().failure} readLabel={s().readLabel} issues={s().issues} class="mx-3 mt-3" />

      <Show when={!neverRead()}>
        <SectionHead id={`rev-${slug()}`}>Revisions</SectionHead>
        <Show
          when={s().revisions.length}
          fallback={<p class="px-3 pb-2 text-[0.8125rem] text-graphite-soft">No decisions recorded yet.</p>}
        >
          <div
            aria-hidden="true"
            class="grid grid-cols-[5.25rem_1fr_auto] gap-3 border-y border-rule bg-titleblock px-3 py-1"
          >
            <Label>Rev</Label>
            <Label>Decision</Label>
            <Label>Date</Label>
          </div>
          <ol aria-labelledby={`rev-${slug()}`}>
            <For each={s().revisions}>
              {(r) => (
                <li
                  class={[
                    'grid grid-cols-[5.25rem_1fr_auto] items-baseline gap-3 border-b border-titleblock px-3 py-1.5 text-[0.8125rem]',
                    { 'revision-cloud': props.delta(key(r.id)) !== undefined },
                  ]}
                >
                  <RowId delta={props.delta(key(r.id))}>
                    <DocLink repo={s().name} id={r.id} />
                  </RowId>
                  <span>
                    {r.title}
                    <Show when={r.status !== 'accepted'}>
                      <span class="ml-1.5 text-xs text-graphite-soft">({r.status})</span>
                    </Show>
                    <Show when={r.supersedes.length}>
                      <span class="block text-xs text-graphite-soft">
                        supersedes{' '}
                        <For each={r.supersedes}>
                          {(id, i) => (
                            <>
                              {i() > 0 ? ', ' : ''}
                              <DocLink repo={s().name} id={id} />
                            </>
                          )}
                        </For>
                      </span>
                    </Show>
                    <Show when={props.delta(key(r.id))}>
                      <Changed />
                    </Show>
                  </span>
                  <span class="whitespace-nowrap text-xs text-graphite-soft">{r.dateLabel}</span>
                </li>
              )}
            </For>
          </ol>
          <Show when={props.hidden.decisions}>
            <p class="px-3 py-2 text-xs text-revision">
              +{props.hidden.decisions} older {props.hidden.decisions === 1 ? 'decision' : 'decisions'} changed
            </p>
          </Show>
        </Show>

        <SectionHead id={`cn-${slug()}`}>Change notices</SectionHead>
        <Show
          when={s().notices.length}
          fallback={<p class="px-3 pb-3 text-[0.8125rem] text-graphite-soft">No open tickets.</p>}
        >
          <ol aria-labelledby={`cn-${slug()}`} class="border-t border-rule">
            <For each={s().notices}>
              {(t) => (
                <li
                  class={[
                    'grid grid-cols-[4.75rem_1fr] gap-3 border-b border-titleblock px-3 py-1.5 text-[0.8125rem]',
                    { 'revision-cloud': props.delta(key(t.id)) !== undefined },
                  ]}
                >
                  <RowId delta={props.delta(key(t.id))}>
                    <DocLink repo={s().name} id={t.id} />
                  </RowId>
                  <span class="flex flex-col">
                    <span>
                      {t.title}
                      <Show when={props.delta(key(t.id))}>
                        <Changed />
                      </Show>
                    </span>
                    <NoticeMeta notice={t} repo={s().name} />
                  </span>
                </li>
              )}
            </For>
          </ol>
          <Show when={s().noticeTotal > s().notices.length}>
            <p class="px-3 py-2 text-xs text-graphite-soft">
              <a href={ticketsHref({ project: s().name })} class="text-register underline">
                +{s().noticeTotal - s().notices.length} more open
              </a>
              <Show when={props.hidden.tickets}>
                <span class="text-revision"> · {props.hidden.tickets} of them changed</span>
              </Show>
            </p>
          </Show>
        </Show>

        <Show when={props.closed.length}>
          <SectionHead id={`closed-${slug()}`}>Closed since your last visit</SectionHead>
          <ol aria-labelledby={`closed-${slug()}`} class="border-t border-rule">
            <For each={props.closed}>
              {(c) => (
                <li class="revision-cloud grid grid-cols-[4.75rem_1fr] gap-3 border-b border-titleblock px-3 py-1.5 text-[0.8125rem] text-graphite-soft">
                  <RowId delta={props.delta(c.key)}>
                    <DocLink repo={s().name} id={c.id} class="text-graphite-soft!" />
                  </RowId>
                  <span>{c.title}</span>
                </li>
              )}
            </For>
          </ol>
        </Show>
        <div class="flex-1 pb-3" />
      </Show>
    </section>
  );
}
