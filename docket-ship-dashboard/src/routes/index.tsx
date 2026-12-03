import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';

import Delta from '../components/Delta';
import Masthead from '../components/Masthead';
import ProjectSheet from '../components/ProjectSheet';
import { GitHubNote, loginOf, readMeta } from '../components/parts';
import { computeChanges, snapshotOf, takeBaseline, type Seen } from '../lib/changes';
import { getOverview } from '../lib/register';

export const route = {
  preload: () => void getOverview(),
} satisfies RouteDefinition;

const EXAMPLE = `{
  "refreshMinutes": 10,
  "repos": [
    { "name": "docket-ship", "path": ".." }
  ]
}`;

export default function Overview() {
  const overview = createMemo(() => getOverview());

  // The browser's record of what it last saw; null until read (and on the
  // server), which shows the last 7 days' decisions instead.
  const [baseline, setBaseline] = createSignal<Seen | null>(null);
  createEffect(
    () => overview(),
    (data) => {
      setBaseline(takeBaseline(snapshotOf(data.sheets)));
    },
  );
  const changes = createMemo(() => computeChanges(overview(), baseline()));

  const changeLabel = () => {
    const { mode, total } = changes();
    if (mode === 'visit') {
      return total ? `${total === 1 ? 'change' : 'changes'} since your last visit` : 'No changes since your last visit';
    }
    return total ? 'decided in the last 7 days' : 'Nothing decided in the last 7 days';
  };

  const meta = () => readMeta(overview().sheets.length, overview().intervalMinutes);

  return (
    <>
      <Title>Register · docket-ship</Title>
      <Masthead current="Overview" meta={meta()} />
      <main class="px-5 pb-12 pt-6 md:px-8">
        <div class="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 class="text-2xl font-semibold tracking-[-0.01em]">Register</h1>
          <p class="flex flex-wrap items-center gap-x-1.5 text-sm text-graphite-soft">
            <span>{overview().dateLabel}</span>
            <Show when={!overview().configError}>
              <span class="inline-flex items-center gap-1.5">
                {/* Only where the line holds both; on a phone the group wraps. */}
                <span aria-hidden="true" class="hidden sm:inline">
                  ·
                </span>
                <Show when={changes().total}>
                  <Delta n={changes().total} />
                </Show>
                <span>
                  <Show when={changes().total}>{changes().total} </Show>
                  {changeLabel()}
                </span>
              </span>
            </Show>
          </p>
          <p class="w-full text-xs text-graphite-soft lg:hidden">{meta()}</p>
        </div>

        <Show
          when={overview().configError}
          fallback={
            <Show
              when={overview().sheets.length}
              fallback={
                <Show
                  when={overview().access.source === 'github'}
                  fallback={<SetupNote message="The config lists no repositories." path={null} />}
                >
                  <GitHubNote login={loginOf(overview().access)} />
                </Show>
              }
            >
              <div class="grid grid-cols-[repeat(auto-fill,minmax(min(24rem,100%),1fr))] items-start gap-6">
                <For each={overview().sheets}>
                  {(sheet) => (
                    <ProjectSheet
                      sheet={sheet}
                      delta={(key) => changes().delta.get(key)}
                      closed={changes().closed[sheet.name] ?? []}
                      hidden={changes().hidden[sheet.name] ?? { decisions: 0, tickets: 0 }}
                    />
                  )}
                </For>
              </div>
            </Show>
          }
        >
          {(error) => <SetupNote message={error().message} path={error().path} />}
        </Show>
      </main>
    </>
  );
}

function SetupNote(props: { message: string; path: string | null }) {
  return (
    <section class="max-w-2xl border-[1.5px] border-graphite bg-sheet p-5">
      <h2 class="text-lg font-bold">No repositories to show</h2>
      <p class="mt-2 text-sm">
        The dashboard reads the repositories listed in its config file
        <Show when={props.path}>
          {(path) => (
            <>
              {' '}
              <span class="break-all font-mono text-xs">{path()}</span>
            </>
          )}
        </Show>
        . {props.message}
      </p>
      <p class="mt-3 text-sm">
        Create it from <span class="font-mono text-xs">dashboard.config.example.json</span>, listing each
        checkout's path relative to the file, then reload:
      </p>
      <pre class="mt-3 overflow-x-auto border border-rule bg-film p-3 font-mono text-xs">{EXAMPLE}</pre>
    </section>
  );
}
