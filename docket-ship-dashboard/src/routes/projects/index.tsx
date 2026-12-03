import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { createMemo, For, Show } from 'solid-js';
import { ColumnHead, Frame, Label, PageHead } from '@docket-ship/ui';

import Masthead from '../../components/Masthead';
import { DocLink, NoRepos, plural, readMeta } from '../../components/parts';
import { projectHref } from '../../lib/links';
import { repoCounts, type RepoCounts } from '../../lib/model';
import type { Repo } from '../../lib/overview-types';
import { getRegister } from '../../lib/register';
import { createChangeMarks } from '../../lib/use-changes';

export const route = {
  preload: () => void getRegister(),
} satisfies RouteDefinition;

const GRID =
  'grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_4rem_4rem_4rem_7.5rem_7rem_5.5rem]';

function checkText(c: RepoCounts) {
  if (c.errors) return plural(c.errors, 'error');
  if (c.warnings) return plural(c.warnings, 'warning');
  return 'passes';
}

export default function Projects() {
  const register = createMemo(() => getRegister());
  const marks = createChangeMarks(() => register().repos);
  const changedIn = (repo: string) => [...marks.changed()].filter((k) => k.startsWith(`${repo}/`)).length;
  const meta = () => readMeta(register().repos.length, register().intervalMinutes);

  return (
    <>
      <Title>Projects · docket-ship</Title>
      <Masthead current="Projects" meta={meta()} />
      <main class="px-5 pb-12 pt-6 md:px-8">
        <PageHead title="Projects" meta={meta()}>
          <span>
            {plural(register().repos.length, 'repository', 'repositories')}{' '}
            {register().access.source === 'github' ? 'picked' : 'in the dashboard config'}
          </span>
        </PageHead>

        <Show
          when={register().repos.length && !register().configError}
          fallback={<NoRepos message={register().configError?.message ?? 'The config lists no repositories.'} access={register().access} />}
        >
          <Frame labelledby="projects-list" class="max-w-6xl">
            <h2 id="projects-list" class="sr-only">
              Projects
            </h2>
            <ColumnHead class={`grid border-t-0 ${GRID}`}>
              <Label>Project</Label>
              <Label class="hidden text-right md:block">Open</Label>
              <Label class="hidden text-right md:block">Doing</Label>
              <Label class="hidden text-right md:block">Blocked</Label>
              <Label class="hidden md:block md:pl-4">Check</Label>
              <Label class="hidden md:block">Read</Label>
              <Label class="hidden md:block">Latest rev</Label>
            </ColumnHead>
            <ol>
              <For each={register().repos}>
                {(repo) => <ProjectRow repo={repo} changed={changedIn(repo.name)} visit={marks.mode() === 'visit'} />}
              </For>
            </ol>
          </Frame>
        </Show>
      </main>
    </>
  );
}

function ProjectRow(props: { repo: Repo; changed: number; visit: boolean }) {
  const r = () => props.repo;
  const c = createMemo(() => repoCounts(props.repo));
  const neverRead = () => r().readLabel === null;
  const read = () => (r().failure ? `failed ${r().failure!.at}` : (r().readLabel ?? '–'));
  const num = 'hidden text-right text-[0.9375rem] font-bold md:block';
  return (
    <li class={['grid items-baseline gap-x-3 border-b border-titleblock px-3 py-2.5 last:border-b-0', GRID]}>
      <span class="flex min-w-0 flex-col">
        <a href={projectHref(r().name)} class="text-[0.9375rem] font-bold text-graphite no-underline hover:underline">
          {r().name}
        </a>
        <span class="mt-0.5 flex flex-wrap gap-x-2 text-xs text-graphite-soft">
          <Show when={r().branch}>
            <span class="font-mono">
              {r().branch}
              {r().commit ? ` · ${r().commit}` : ''}
            </span>
          </Show>
          <Show when={!neverRead()}>
            <span>
              {plural(c().specs, 'spec')} · {plural(c().decisions, 'decision')}
            </span>
          </Show>
          <Show when={props.changed}>
            <span class="text-revision">
              {props.visit ? `${props.changed} changed since your last visit` : `${props.changed} decided in the last 7 days`}
            </span>
          </Show>
        </span>
        {/* Below md the columns fold into one line. */}
        <span class="mt-0.5 text-xs md:hidden">
          <Show when={!neverRead()} fallback={<span class="text-revision">Not read yet</span>}>
            {c().open} open · {c().doing} doing
            <Show when={c().blocked}>
              {' '}
              · <span class="text-revision">{c().blocked} blocked</span>
            </Show>{' '}
            · check <span class={c().errors ? 'text-revision' : undefined}>{checkText(c())}</span>
            <Show when={c().latestRev}>
              {(id) => (
                <>
                  {' '}
                  · latest <DocLink repo={r().name} id={id()} />
                </>
              )}
            </Show>
          </Show>
        </span>
      </span>
      <span class="text-right text-xs md:hidden">
        <span class={r().failure ? 'text-revision' : 'text-graphite-soft'}>
          {r().failure || neverRead() ? read() : `read ${read()}`}
        </span>
      </span>
      <span class={num}>{neverRead() ? '–' : c().open}</span>
      <span class={num}>{neverRead() ? '–' : c().doing}</span>
      <span class={[num, c().blocked > 0 && 'text-revision']}>{neverRead() ? '–' : c().blocked}</span>
      <span class={['hidden text-[0.8125rem] font-medium md:block md:pl-4', c().errors > 0 && 'text-revision']}>
        {neverRead() ? '–' : checkText(c())}
      </span>
      <span class={['hidden text-[0.8125rem] font-medium md:block', r().failure && 'text-revision']}>{read()}</span>
      <span class="hidden md:block">
        <Show when={c().latestRev} fallback="–">
          {(id) => <DocLink repo={r().name} id={id()} />}
        </Show>
      </span>
    </li>
  );
}
