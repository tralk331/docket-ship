import { Meta, Title } from '@solidjs/meta';
import { For } from 'solid-js';
import { Label } from '@docket-ship/ui';

import DocsShell, { GROUPS } from '../../components/DocsShell';

const INTRO: Record<string, string> = {
  Start: 'Set up a project and learn the three kinds of doc.',
  Guides: 'One job each: the plugin, moving old docs, teams, CI and the dashboard.',
  Reference: "Every header key, command, setting and check, built from the tool's own files.",
};

/** The docs index: every page by group, with its one-line description. */
export default function DocsIndex() {
  return (
    <DocsShell>
      <Title>Docs · docket-ship</Title>
      <Meta name="description" content="How to set up and use docket-ship: getting started, guides and reference." />
      <div class="border-[1.5px] border-graphite bg-sheet">
        <header class="border-b border-rule px-5 pb-5 pt-6 md:px-10 md:pt-8">
          <h1 class="text-[2rem] font-semibold leading-tight tracking-[-0.02em]">Docs</h1>
          <p class="mt-2 max-w-[68ch] text-[1.0625rem] leading-relaxed text-graphite-soft">
            New to docket-ship? Start with{' '}
            <a href="/docs/getting-started" class="font-medium text-register underline">
              Getting started
            </a>
            . It sets up a project and walks through a first spec, decision and ticket.
          </p>
        </header>
        <For each={GROUPS}>
          {(g) => (
            <section aria-labelledby={`group-${g.group}`} class="border-b border-rule last:border-b-0">
              <div class="flex flex-wrap items-baseline gap-x-4 bg-titleblock px-5 py-1.5 md:px-10">
                <h2 id={`group-${g.group}`}>
                  <Label>{g.group}</Label>
                </h2>
                <p class="text-xs text-graphite-soft">{INTRO[g.group]}</p>
              </div>
              <ul>
                <For each={g.pages}>
                  {(p) => (
                    <li class="border-t border-titleblock first:border-t-0">
                      <a
                        href={`/docs/${p.slug}`}
                        class="grid gap-x-6 gap-y-0.5 px-5 py-3 no-underline transition-colors duration-150 hover:bg-film md:grid-cols-[16rem_minmax(0,1fr)] md:px-10"
                      >
                        <span class="text-[0.9375rem] font-semibold text-register">{p.title}</span>
                        <span class="text-sm text-graphite-soft">{p.description}</span>
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </section>
          )}
        </For>
      </div>
    </DocsShell>
  );
}
