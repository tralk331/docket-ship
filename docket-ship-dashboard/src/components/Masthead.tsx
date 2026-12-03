import { createMemo, For, Show } from 'solid-js';
import { MastheadBar, Tab, Tabs } from '@docket-ship/ui';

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
    <MastheadBar home={paths()}>
      <Tabs label="Views">
        <For each={VIEWS}>
          {(view) => (
            <Tab href={view.href()} current={props.current === view.label}>
              {view.label}
            </Tab>
          )}
        </For>
      </Tabs>
      <div class="ml-auto flex items-center gap-x-5">
        <Show when={props.meta}>
          <p class="hidden text-xs text-graphite-soft lg:block">{props.meta}</p>
        </Show>
        <Show when={onGitHub(access())}>{(github) => <Account access={github()} current={props.current} />}</Show>
      </div>
    </MastheadBar>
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
