import { For, Show } from 'solid-js';

import { decisionsHref, projectsHref, ticketsHref } from '../lib/links';
import { paths } from '../router';

// The views from docs/spec/dashboard.md.
const VIEWS: { label: string; href: () => string }[] = [
  { label: 'Overview', href: () => paths() },
  { label: 'Tickets', href: () => ticketsHref() },
  { label: 'Decisions', href: () => decisionsHref() },
  { label: 'Projects', href: () => projectsHref() },
];

export default function Masthead(props: { current?: string; meta?: string }) {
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
      <Show when={props.meta}>
        <p class="ml-auto hidden text-xs text-graphite-soft lg:block">{props.meta}</p>
      </Show>
    </header>
  );
}
