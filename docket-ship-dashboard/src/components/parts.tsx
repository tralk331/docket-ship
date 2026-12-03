// The dashboard's own parts: doc links, row ids, priorities, the repo's
// trouble notes and the empty states. Generic parts are in @docket-ship/ui.
import { For, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { BUTTON } from '@docket-ship/ui';

import { docHref } from '../lib/links';
import type { Access, Issue, Priority } from '../lib/overview-types';
import Delta from './Delta';

export function plural(n: number, word: string, many = `${word}s`) {
  return `${n} ${n === 1 ? word : many}`;
}

export function Changed() {
  return <span class="sr-only"> (changed since your last visit)</span>;
}

const ID_LINK =
  'font-mono text-xs font-medium text-register no-underline decoration-register/50 underline-offset-2 hover:underline';

/** A doc id, linked to its page when the repo has it. */
export function DocLink(props: { repo: string; id: string; exists?: boolean; class?: string }) {
  return (
    <Show
      when={props.exists !== false}
      fallback={
        <span class={['font-mono text-xs text-graphite-soft', props.class]}>
          {props.id}
          <span class="sr-only"> (not in this repository)</span>
        </span>
      }
    >
      <a href={docHref(props.repo, props.id)} class={[ID_LINK, props.class]}>
        {props.id}
      </a>
    </Show>
  );
}

/** Ids as a comma-separated run of links. */
export function DocLinks(props: { repo: string; ids: string[]; has: (id: string) => boolean }) {
  return (
    <For each={props.ids}>
      {(id, i) => (
        <>
          {i() > 0 ? ', ' : ''}
          <DocLink repo={props.repo} id={id} exists={props.has(id)} />
        </>
      )}
    </For>
  );
}

/** The id column of a register row, with the delta mark when it changed. */
export function RowId(props: { delta?: number; children: JSX.Element }) {
  return (
    <span class="flex items-center gap-1.5 self-start pt-px">
      <Show when={props.delta}>{(n) => <Delta n={n()} />}</Show>
      {props.children}
    </span>
  );
}

export function PriorityTag(props: { priority: Priority }) {
  return (
    <Show when={props.priority !== 'normal'}>
      <span
        class={[
          'font-stretch-condensed font-semibold uppercase tracking-[0.06em]',
          props.priority === 'urgent' && 'text-revision',
          props.priority === 'high' && 'text-graphite',
        ]}
      >
        {props.priority}
      </span>
    </Show>
  );
}

const ISSUES_SHOWN = 3;

function IssueList(props: { issues: Issue[]; all?: boolean }) {
  const shown = () => (props.all ? props.issues : props.issues.slice(0, ISSUES_SHOWN));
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
      <Show when={props.issues.length > shown().length}>
        <li>+{props.issues.length - shown().length} more</li>
      </Show>
    </ul>
  );
}

/** A failed read and the check's findings, as dashed notes. */
export function RepoNotes(props: {
  failure: { at: string; message: string } | null;
  readLabel: string | null;
  issues: Issue[];
  /** List every finding, not the first few. */
  all?: boolean;
  class?: string;
}) {
  const errors = () => props.issues.filter((i) => i.level === 'error');
  const warnings = () => props.issues.filter((i) => i.level === 'warning');
  return (
    <>
      <Show when={props.failure}>
        {(failure) => (
          <div
            role="note"
            class={['border border-dashed border-revision px-2.5 py-2 text-xs text-revision', props.class]}
          >
            Could not read this repository at {failure().at}: {failure().message}{' '}
            {props.readLabel ? `Showing the read from ${props.readLabel}.` : 'Nothing has been read from it yet.'}
          </div>
        )}
      </Show>
      <Show when={errors().length}>
        <div
          role="note"
          class={['border border-dashed border-revision px-2.5 py-2 text-xs text-revision', props.class]}
        >
          <p class="mb-1 font-semibold">docket-ship check found {plural(errors().length, 'error')}</p>
          <IssueList issues={errors()} all={props.all} />
        </div>
      </Show>
      <Show when={warnings().length}>
        <div
          role="note"
          class={['border border-dashed border-rule px-2.5 py-2 text-xs text-graphite-soft', props.class]}
        >
          <p class="mb-1 font-semibold text-graphite">{plural(warnings().length, 'check warning')}</p>
          <IssueList issues={warnings()} all={props.all} />
        </div>
      </Show>
    </>
  );
}

/** "· ⚠3 changed since your last visit" for a heading line. */
export function ChangeLine(props: { n: number; text: string; first?: boolean }) {
  return (
    <span class="inline-flex items-center gap-1.5">
      <Show when={!props.first}>
        {/* Only where the line holds both; on a phone the group wraps. */}
        <span aria-hidden="true" class="hidden sm:inline">
          ·
        </span>
      </Show>
      <Show when={props.n}>
        <Delta n={props.n} />
      </Show>
      <span>{props.text}</span>
    </span>
  );
}

/**
 * Shown when there is nothing to read, on pages other than the overview:
 * the config is missing or lists nothing, or a demo visitor has not signed
 * in or picked repos.
 */
export function NoRepos(props: { message: string; access: Access }) {
  return (
    <Show
      when={props.access.source === 'github' ? props.access : null}
      fallback={
        <section class="max-w-2xl border-[1.5px] border-graphite bg-sheet p-5">
          <h2 class="text-lg font-bold">No repositories to show</h2>
          <p class="mt-2 text-sm">
            {props.message} The{' '}
            <a href="/" class="text-register underline">
              overview
            </a>{' '}
            explains how to set up the config file.
          </p>
        </section>
      }
    >
      {(access) => <GitHubNote login={access().login} />}
    </Show>
  );
}

/** The demo site's first step: sign in with GitHub, then pick repos (D-0015). */
export function GitHubNote(props: { login: string | null }) {
  return (
    <section class="max-w-2xl border-[1.5px] border-graphite bg-sheet p-5">
      <Show
        when={props.login}
        fallback={
          <>
            <h2 class="text-lg font-bold">Show your own repositories</h2>
            <p class="mt-2 text-sm">
              Sign in with GitHub, then pick the repositories to show. Each needs a{' '}
              <span class="font-mono text-xs">docket-ship.cfg</span> at its root. The dashboard reads them with
              read-only access, keeps your sign-in in this browser only, and never writes to a repository.
            </p>
            <p class="mt-4">
              {/* rel="external": a server route, not a page the router renders. */}
              <a href="/auth/login" rel="external" class={BUTTON}>
                Sign in with GitHub
              </a>
            </p>
          </>
        }
      >
        <h2 class="text-lg font-bold">No repositories picked</h2>
        <p class="mt-2 text-sm">
          Pick the repositories to show. Each needs a <span class="font-mono text-xs">docket-ship.cfg</span> at its
          root.
        </p>
        <p class="mt-4">
          <a href="/connect" class={BUTTON}>
            Pick repositories
          </a>
        </p>
      </Show>
    </section>
  );
}

/** The masthead's line: "Read-only · 2 repositories · read every 10 min". */
export function readMeta(repos: number, minutes: number) {
  return `Read-only · ${plural(repos, 'repository', 'repositories')} · read every ${minutes} min`;
}

/** The signed-in GitHub user on the demo site, else null. */
export const loginOf = (access: Access) => (access.source === 'github' ? access.login : null);
