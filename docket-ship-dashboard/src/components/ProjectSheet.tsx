import { For, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';

import type { Closed } from '../lib/changes';
import type { Issue, Notice, Sheet } from '../lib/overview-types';
import Delta from './Delta';

const ISSUES_SHOWN = 3;

function Label(props: { children: JSX.Element }) {
  return (
    <span class="font-stretch-condensed text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-graphite-soft">
      {props.children}
    </span>
  );
}

/** One labelled cell of the title block. */
function Cell(props: { label: string; children: JSX.Element; trouble?: boolean; count?: boolean }) {
  return (
    <div class="bg-sheet px-3 py-1.5">
      <dt>
        <Label>{props.label}</Label>
      </dt>
      <dd
        class={[
          props.count ? 'text-lg font-bold' : 'text-[0.9375rem] font-medium',
          props.trouble ? 'text-revision' : 'text-graphite',
        ]}
      >
        {props.children}
      </dd>
    </div>
  );
}

function Changed() {
  return <span class="sr-only"> (changed since your last visit)</span>;
}

function SectionHead(props: { children: JSX.Element; id: string }) {
  return (
    <h3 id={props.id} class="px-3 pb-1 pt-3">
      <Label>{props.children}</Label>
    </h3>
  );
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function checkText(sheet: Sheet) {
  const { errors, warnings } = sheet.check;
  if (errors) return plural(errors, 'error');
  if (warnings) return plural(warnings, 'warning');
  return 'passes';
}

function IssueList(props: { issues: Issue[] }) {
  const shown = () => props.issues.slice(0, ISSUES_SHOWN);
  return (
    <ul class="space-y-1">
      <For each={shown()}>
        {(issue) => (
          <li class="break-words">
            <span class="font-mono text-[0.6875rem]">
              {issue.path}
              {issue.line ? `:${issue.line}` : ''}
            </span>{' '}
            {issue.message}
          </li>
        )}
      </For>
      <Show when={props.issues.length > ISSUES_SHOWN}>
        <li>+{props.issues.length - ISSUES_SHOWN} more</li>
      </Show>
    </ul>
  );
}

function NoticeMeta(props: { notice: Notice }) {
  const n = () => props.notice;
  const has = () => n().priority !== 'normal' || n().status === 'doing' || n().assignee || n().heldBy.length;
  return (
    <Show when={has()}>
      <span class="mt-0.5 flex flex-wrap gap-x-2 text-xs text-graphite-soft">
        <Show when={n().priority !== 'normal'}>
          <span
            class={[
              'font-stretch-condensed font-semibold uppercase tracking-[0.06em]',
              n().priority === 'urgent' && 'text-revision',
              n().priority === 'high' && 'text-graphite',
            ]}
          >
            {n().priority}
          </span>
        </Show>
        <Show when={n().status === 'doing'}>
          <span class="font-semibold text-register">doing</span>
        </Show>
        <Show when={n().assignee}>{(who) => <span>@{who()}</span>}</Show>
        <Show when={n().heldBy.length}>
          <span class="text-revision">held by {n().heldBy.join(', ')}</span>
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
  const errors = () => s().issues.filter((i) => i.level === 'error');
  const warnings = () => s().issues.filter((i) => i.level === 'warning');

  return (
    <section aria-labelledby={`sheet-${slug()}`} class="flex flex-col border-[1.5px] border-graphite bg-sheet">
      <div class="flex items-baseline justify-between gap-3 px-3 py-2.5">
        <h2 id={`sheet-${slug()}`} class="text-xl font-bold tracking-[-0.01em]">
          {s().name}
        </h2>
        <Show when={s().branch}>
          <span class="truncate font-mono text-xs text-graphite-soft">
            {s().branch}
            {s().commit ? ` · ${s().commit}` : ''}
          </span>
        </Show>
      </div>

      <dl class="grid grid-cols-3 gap-px border-y-[1.5px] border-graphite bg-rule">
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
          <span class="font-mono text-[0.8125rem] font-medium">{s().latestRev ?? '–'}</span>
        </Cell>
      </dl>

      <Show when={s().failure}>
        {(failure) => (
          <div role="note" class="mx-3 mt-3 border border-dashed border-revision px-2.5 py-2 text-xs text-revision">
            Could not read this repository at {failure().at}: {failure().message}{' '}
            {neverRead() ? 'Nothing has been read from it yet.' : `Showing the read from ${s().readLabel}.`}
          </div>
        )}
      </Show>
      <Show when={errors().length}>
        <div role="note" class="mx-3 mt-3 border border-dashed border-revision px-2.5 py-2 text-xs text-revision">
          <p class="mb-1 font-semibold">docket-ship check found {plural(errors().length, 'error')}</p>
          <IssueList issues={errors()} />
        </div>
      </Show>
      <Show when={warnings().length}>
        <div role="note" class="mx-3 mt-3 border border-dashed border-rule px-2.5 py-2 text-xs text-graphite-soft">
          <p class="mb-1 font-semibold text-graphite">{plural(warnings().length, 'check warning')}</p>
          <IssueList issues={warnings()} />
        </div>
      </Show>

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
                  <span class="flex items-center gap-1.5 self-start pt-px">
                    <Show when={props.delta(key(r.id))}>{(n) => <Delta n={n()} />}</Show>
                    <span class="font-mono text-xs font-medium text-register">{r.id}</span>
                  </span>
                  <span>
                    {r.title}
                    <Show when={r.status !== 'accepted'}>
                      <span class="ml-1.5 text-xs text-graphite-soft">({r.status})</span>
                    </Show>
                    <Show when={r.supersedes.length}>
                      <span class="block text-xs text-graphite-soft">supersedes {r.supersedes.join(', ')}</span>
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
                  <span class="flex items-center gap-1.5 self-start pt-px">
                    <Show when={props.delta(key(t.id))}>{(n) => <Delta n={n()} />}</Show>
                    <span class="font-mono text-xs font-medium text-register">{t.id}</span>
                  </span>
                  <span class="flex flex-col">
                    <span>
                      {t.title}
                      <Show when={props.delta(key(t.id))}>
                        <Changed />
                      </Show>
                    </span>
                    <NoticeMeta notice={t} />
                  </span>
                </li>
              )}
            </For>
          </ol>
          <Show when={s().noticeTotal > s().notices.length}>
            <p class="px-3 py-2 text-xs text-graphite-soft">
              +{s().noticeTotal - s().notices.length} more open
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
                  <span class="flex items-center gap-1.5">
                    <Show when={props.delta(c.key)}>{(n) => <Delta n={n()} />}</Show>
                    <span class="font-mono text-xs font-medium">{c.id}</span>
                  </span>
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
