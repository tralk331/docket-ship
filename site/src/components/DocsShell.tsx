import { For } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { Label } from '@docket-ship/ui';
import pages from 'virtual:docs';

import Footer from './Footer';
import Masthead from './Masthead';

/** The docs pages by group, in the sidebar's order. */
export const GROUPS = [...new Set(pages.map((p) => p.group))].map((group) => ({
  group,
  pages: pages.filter((p) => p.group === group),
}));

function PageList(props: { current?: string }) {
  return (
    <For each={GROUPS}>
      {(g) => (
        <div class="mb-5 last:mb-0">
          <h2 class="mb-1.5 px-3">
            <Label>{g.group}</Label>
          </h2>
          <ul class="flex flex-col gap-px">
            <For each={g.pages}>
              {(p) => (
                <li>
                  <a
                    href={`/docs/${p.slug}`}
                    aria-current={props.current === p.slug ? 'page' : undefined}
                    class="block rounded-[3px] px-3 py-1.5 text-sm text-graphite no-underline transition-colors duration-150 hover:bg-titleblock aria-[current=page]:bg-register aria-[current=page]:font-semibold aria-[current=page]:text-white aria-[current=page]:hover:bg-register"
                  >
                    {p.title}
                  </a>
                </li>
              )}
            </For>
          </ul>
        </div>
      )}
    </For>
  );
}

/**
 * Every docs page: the masthead, the page list (a sidebar from `lg`, a
 * Contents disclosure below it), then the page.
 */
export default function DocsShell(props: { current?: string; children: JSX.Element }) {
  return (
    <>
      <Masthead current="Docs" />
      <div class="mx-auto grid max-w-[84rem] grid-cols-[minmax(0,1fr)] gap-x-10 px-5 md:px-8 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <details class="contents-drawer group mt-5 border-[1.5px] border-graphite bg-sheet lg:hidden">
          <summary class="flex cursor-pointer list-none items-center justify-between px-4 py-2.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            Contents
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              class="size-4 text-graphite-soft group-open:rotate-90 motion-safe:transition-transform motion-safe:duration-150"
            >
              <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.5" />
            </svg>
          </summary>
          <nav aria-label="Docs" class="border-t border-rule px-1 py-3">
            <PageList current={props.current} />
          </nav>
        </details>
        <nav aria-label="Docs" class="hidden lg:block">
          <div class="sticky top-0 max-h-screen overflow-y-auto py-10 pr-1">
            <PageList current={props.current} />
          </div>
        </nav>
        <main class="min-w-0 py-6 lg:py-10">{props.children}</main>
      </div>
      <Footer />
    </>
  );
}
