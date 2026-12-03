// The Drawing Register's shared parts: the condensed label, title-block
// cells, section heads, doc links and the repo's trouble notes.
import { For, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { docHref } from '../lib/links';
import type { Access, Issue, Priority } from '../lib/overview-types';
import Delta from './Delta';

export function plural(n: number, word: string, many = `${word}s`) {
  return `${n} ${n === 1 ? word : many}`;
}

export function Label(props: { children: JSX.Element; class?: string }) {
  return (
    <span
      class={[
        'font-stretch-condensed text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-graphite-soft',
        props.class,
      ]}
    >
      {props.children}
    </span>
  );
}

/** A title block: a ruled grid of labelled cells. */
export function TitleBlock(props: { children: JSX.Element; class?: string }) {
  return <dl class={['grid gap-px bg-rule', props.class]}>{props.children}</dl>;
}

/** One labelled cell of a title block. */
export function Cell(props: { label: string; children: JSX.Element; trouble?: boolean; count?: boolean }) {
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

export function Changed() {
  return <span class="sr-only"> (changed since your last visit)</span>;
}

export function SectionHead(props: { children: JSX.Element; id: string; level?: 2 | 3 }) {
  return (
    <Show
      when={props.level === 3}
      fallback={
        <h2 id={props.id} class="px-3 pb-1 pt-3">
          <Label>{props.children}</Label>
        </h2>
      }
    >
      <h3 id={props.id} class="px-3 pb-1 pt-3">
        <Label>{props.children}</Label>
      </h3>
    </Show>
  );
}

/** The ruled column header of a register list; the rows carry the meaning. */
export function ColumnHead(props: { class: string; children: JSX.Element }) {
  return (
    <div aria-hidden="true" class={['gap-3 border-y border-rule bg-titleblock px-3 py-1', props.class]}>
      {props.children}
    </div>
  );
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

/** A page's heading: an optional trail above, the title, a soft context line. */
export function PageHead(props: {
  title: JSX.Element;
  children?: JSX.Element;
  meta?: string;
  trail?: JSX.Element;
}) {
  return (
    <div class="mb-5">
      <Show when={props.trail}>
        <nav aria-label="Breadcrumb" class="mb-1.5 text-sm text-graphite-soft">
          {props.trail}
        </nav>
      </Show>
      <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 class="text-2xl font-semibold tracking-[-0.01em]">{props.title}</h1>
        <Show when={props.children}>
          <p class="flex flex-wrap items-center gap-x-1.5 text-sm text-graphite-soft">{props.children}</p>
        </Show>
        <Show when={props.meta}>
          <p class="w-full text-xs text-graphite-soft lg:hidden">{props.meta}</p>
        </Show>
      </div>
    </div>
  );
}

/** The sheet frame every register page draws on. */
export function Frame(props: { children: JSX.Element; class?: string; labelledby?: string }) {
  return (
    <section aria-labelledby={props.labelledby} class={['border-[1.5px] border-graphite bg-sheet', props.class]}>
      {props.children}
    </section>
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

const BUTTON =
  'inline-block rounded-[3px] bg-register px-4 py-2 text-sm font-semibold text-white no-underline transition-colors duration-150 hover:bg-graphite';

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
