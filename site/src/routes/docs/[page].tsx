import { Meta, Title } from '@solidjs/meta';
import { useParams, type RouteDefinition } from '@solidjs/router';
import { httpStatus } from '@solidjs/web';
import { createMemo, For, Show } from 'solid-js';
import { Label } from '@docket-ship/ui';
import pages from 'virtual:docs';

import DocsShell from '../../components/DocsShell';
import { REPO_URL } from '../../links';

const find = (slug: string) => pages.findIndex((p) => p.slug === slug);

// One docs page from site/content/docs, rendered to HTML at build time by
// scripts/docs-plugin.ts. scripts/prerender.mjs lists the slugs.
export const route = {
  preload: ({ params }) => {
    if (find(params.page ?? '') < 0) httpStatus(404);
  },
} satisfies RouteDefinition;

function Neighbour(props: { slug: string; title: string; rel: 'prev' | 'next' }) {
  return (
    <a
      href={`/docs/${props.slug}`}
      rel={props.rel}
      class={[
        'group flex flex-col gap-0.5 px-4 py-3 no-underline transition-colors duration-150 hover:bg-titleblock',
        props.rel === 'next' && 'items-end text-right sm:col-start-2',
      ]}
    >
      <Label>{props.rel === 'prev' ? 'Previous' : 'Next'}</Label>
      <span class="text-[0.9375rem] font-semibold text-register">{props.title}</span>
    </a>
  );
}

export default function DocPage() {
  const params = useParams<{ page: string }>();
  const at = createMemo(() => find(params.page));

  return (
    <DocsShell current={params.page}>
      <Show
        when={pages[at()]}
        fallback={
          <>
            <Title>Not found · docket-ship docs</Title>
            <h1 class="text-2xl font-semibold tracking-[-0.01em]">No such page</h1>
            <p class="mt-2 text-sm text-graphite-soft">
              The docs have no page called <code class="font-mono text-xs">{params.page}</code>. The list on this page
              has every one.
            </p>
          </>
        }
      >
        {(page) => (
          <div class="grid grid-cols-[minmax(0,1fr)] gap-x-10 xl:grid-cols-[minmax(0,42rem)_12rem]">
            <article class="max-w-[42rem] border-[1.5px] border-graphite bg-sheet">
              <Title>{`${page().title} · docket-ship docs`}</Title>
              <Meta name="description" content={page().description} />
              <header class="border-b border-rule px-5 pb-5 pt-6 md:px-10 md:pt-8">
                <h1 class="text-[2rem] font-semibold leading-tight tracking-[-0.02em]">{page().title}</h1>
                <p class="mt-2 max-w-[68ch] text-[1.0625rem] leading-relaxed text-graphite-soft">
                  {page().description}
                </p>
              </header>
              {/* The HTML is this repo's own markdown, rendered at build time
                  (scripts/docs-plugin.ts); nothing a visitor sends reaches it. */}
              {/* oxlint-disable-next-line solid/no-innerhtml */}
              <div class="doc px-5 py-6 md:px-10 md:py-8" innerHTML={page().html} />
              <nav aria-label="Previous and next pages" class="grid border-t border-rule sm:grid-cols-2">
                <Show when={pages[at() - 1]}>
                  {(prev) => <Neighbour slug={prev().slug} title={prev().title} rel="prev" />}
                </Show>
                <Show when={pages[at() + 1]}>
                  {(next) => <Neighbour slug={next().slug} title={next().title} rel="next" />}
                </Show>
              </nav>
              <p class="border-t border-titleblock px-5 py-3 text-sm md:px-10">
                <a
                  href={`${REPO_URL}/edit/main/${page().source}`}
                  class="text-graphite-soft underline hover:text-graphite"
                >
                  Edit this page on GitHub
                </a>
              </p>
            </article>
            <Show when={page().sections.length > 1}>
              <nav aria-label="On this page" class="hidden xl:block">
                <div class="sticky top-0 pt-1">
                  <h2 class="mb-1.5">
                    <Label>On this page</Label>
                  </h2>
                  <ul class="border-l border-rule">
                    <For each={page().sections}>
                      {(section) => (
                        <li>
                          <a
                            href={`#${section.id}`}
                            class="-ml-px block border-l border-transparent py-1 pl-3 text-sm text-graphite-soft no-underline transition-colors duration-150 hover:border-graphite hover:text-graphite"
                          >
                            {section.text}
                          </a>
                        </li>
                      )}
                    </For>
                  </ul>
                </div>
              </nav>
            </Show>
          </div>
        )}
      </Show>
    </DocsShell>
  );
}
