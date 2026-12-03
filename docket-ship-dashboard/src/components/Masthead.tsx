import { createMemo, For, Show } from 'solid-js';

import { decisionsHref, projectsHref, ticketsHref } from '../lib/links';
import type { Access } from '../lib/overview-types';
import { getAccess } from '../lib/register';
import { paths } from '../router';

// The views from docs/spec/dashboard.md.
const VIEWS: { label: string; href: () => string }[] = [
  { label: 'Overview', href: () => paths() },
  { label: 'Tickets', href: () => ticketsHref() },
  { label: 'Decisions', href: () => decisionsHref() },
  { label: 'Projects', href: () => projectsHref() },
];

type GitHubAccess = Extract<Access, { source: 'github' }>;
const onGitHub = (access: Access): GitHubAccess | null => (access.source === 'github' ? access : null);

export default function Masthead(props: { current?: string; meta?: string }) {
  const access = createMemo(() => getAccess());

  return (
    <header class="flex flex-wrap items-center gap-x-8 gap-y-2 border-b-2 border-graphite bg-sheet px-5 py-3 md:px-8">
      <a href={paths()} class="text-[1.0625rem] font-bold tracking-[-0.01em] text-graphite no-underline">
        docket-ship
      </a>
      <nav aria-label="Views" class="-mx-1 overflow-x-auto">
        <ul class="flex gap-1 px-1">
          <For each={VIEWS}>
            {(view) => (
              <li>
                <a
                  href={view.href()}
                  aria-current={props.current === view.label ? 'page' : undefined}
                  class="block whitespace-nowrap rounded-[3px] px-3 py-1.5 text-sm text-graphite no-underline transition-colors duration-150 hover:bg-titleblock aria-[current=page]:bg-register aria-[current=page]:hover:bg-register aria-[current=page]:font-semibold aria-[current=page]:text-white"
                >
                  {view.label}
                </a>
              </li>
            )}
          </For>
        </ul>
      </nav>
      <div class="ml-auto flex items-center gap-x-5">
        <Show when={props.meta}>
          <p class="hidden text-xs text-graphite-soft lg:block">{props.meta}</p>
        </Show>
        <Show when={onGitHub(access())}>{(github) => <Account access={github()} current={props.current} />}</Show>
      </div>
    </header>
  );
}

/** The demo site's sign-in state (D-0015). */
function Account(props: { access: GitHubAccess; current?: string }) {
  return (
    <Show
      when={props.access.login}
      fallback={
        // rel="external": a server route, not a page the router renders.
        <a href="/auth/login" rel="external" class="whitespace-nowrap text-sm font-medium text-register underline">
          Sign in with GitHub
        </a>
      }
    >
      {(login) => (
        <div class="flex items-center gap-x-3 text-sm">
          <span class="font-mono text-xs text-graphite-soft">{login()}</span>
          <a
            href="/connect"
            aria-current={props.current === 'Repositories' ? 'page' : undefined}
            class="whitespace-nowrap text-register underline aria-[current=page]:font-semibold aria-[current=page]:no-underline"
          >
            Repositories
          </a>
          <form method="post" action="/auth/logout">
            <button type="submit" class="cursor-pointer whitespace-nowrap text-graphite-soft underline hover:text-graphite">
              Sign out
            </button>
          </form>
        </div>
      )}
    </Show>
  );
}
