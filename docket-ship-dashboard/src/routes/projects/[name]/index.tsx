import { Title } from '@solidjs/meta';
import { useParams, type RouteDefinition } from '@solidjs/router';
import { createMemo, For, Show } from 'solid-js';
import { Cell, Frame, PageHead, SectionHead, TitleBlock } from '@docket-ship/ui';

import Masthead from '../../../components/Masthead';
import { ChangeLine, Changed, DocLink, DocLinks, NoRepos, RepoNotes, RowId, plural, readMeta } from '../../../components/parts';
import TicketRow from '../../../components/TicketRow';
import { numberInOrder } from '../../../lib/changes';
import { projectsHref, ticketsHref } from '../../../lib/links';
import { byIndexOrder, byNewest, docIndex, findRepo, isLive, repoCounts } from '../../../lib/model';
import type { Doc, Repo } from '../../../lib/overview-types';
import { getRegister } from '../../../lib/register';
import { changeLabel, createChangeMarks } from '../../../lib/use-changes';

export const route = {
  preload: () => void getRegister(),
} satisfies RouteDefinition;

export default function Project() {
  const params = useParams<{ name: string }>();
  const register = createMemo(() => getRegister());
  const repo = createMemo(() => findRepo(register().repos, params.name));
  const meta = () => readMeta(register().repos.length, register().intervalMinutes);

  return (
    <>
      <Title>{repo()?.name ?? 'No such project'} · docket-ship</Title>
      <Masthead current="Projects" meta={meta()} />
      <main class="px-5 pb-12 pt-6 md:px-8">
        <Show
          when={repo()}
          fallback={
            <>
              <PageHead title="No such project" trail={<a href={projectsHref()} class="text-register underline">Projects</a>} />
              <Show
                when={register().repos.length}
                fallback={<NoRepos message="The config lists no repositories." access={register().access} />}
              >
                <p class="max-w-2xl border-[1.5px] border-graphite bg-sheet p-5 text-sm">
                  The dashboard shows no repository named{' '}
                  <span class="font-mono text-xs">{params.name}</span>. See{' '}
                  <a href={projectsHref()} class="text-register underline">
                    every project
                  </a>
                  .
                </p>
              </Show>
            </>
          }
        >
          {(r) => <ProjectBody repo={r()} />}
        </Show>
      </main>
    </>
  );
}

function ProjectBody(props: { repo: Repo }) {
  const r = () => props.repo;
  const index = createMemo(() => docIndex(props.repo));
  const has = (id: string) => index().has(id);
  const c = createMemo(() => repoCounts(props.repo));
  const neverRead = () => r().readLabel === null;

  const specs = createMemo(() => r().docs.filter((d) => d.type === 'spec'));
  const decisions = createMemo(() => r().docs.filter((d) => d.type === 'decision').sort(byNewest));
  const live = createMemo(() => r().docs.filter(isLive).sort(byIndexOrder));
  const closed = createMemo(() =>
    r()
      .docs.filter((d) => d.type === 'ticket' && !isLive(d))
      .sort((a, b) => b.id.localeCompare(a.id)),
  );
  const openFor = (spec: string) => live().filter((t) => t.specs.includes(spec));

  const marks = createChangeMarks(() => [props.repo]);
  // Reading order: decisions (left column), then tickets.
  const delta = createMemo(() =>
    numberInOrder(
      [...decisions(), ...live()].map((d) => `${d.repo}/${d.id}`),
      marks.changed(),
    ),
  );
  const key = (d: Doc) => `${d.repo}/${d.id}`;

  return (
    <>
      <PageHead
        title={r().name}
        trail={
          <a href={projectsHref()} class="text-register underline">
            Projects
          </a>
        }
      >
        <Show when={r().branch}>
          <span class="font-mono text-xs">
            {r().branch}
            {r().commit ? ` · ${r().commit}` : ''}
          </span>
        </Show>
        <ChangeLine n={delta().size} text={changeLabel(marks.mode(), delta().size)} first={!r().branch} />
      </PageHead>

      <Frame class="mb-6 max-w-6xl" labelledby="project-block">
        <h2 id="project-block" class="sr-only">
          Status
        </h2>
        <TitleBlock class="grid-cols-2 sm:grid-cols-4 lg:grid-cols-8">
          <Cell label="Open" count>
            {neverRead() ? '–' : c().open}
          </Cell>
          <Cell label="Doing" count>
            {neverRead() ? '–' : c().doing}
          </Cell>
          <Cell label="Blocked" count trouble={c().blocked > 0}>
            {neverRead() ? '–' : c().blocked}
          </Cell>
          <Cell label="Specs" count>
            {neverRead() ? '–' : c().specs}
          </Cell>
          <Cell label="Decisions" count>
            {neverRead() ? '–' : c().decisions}
          </Cell>
          <Cell label="Check" trouble={c().errors > 0}>
            {neverRead()
              ? '–'
              : c().errors
                ? plural(c().errors, 'error')
                : c().warnings
                  ? plural(c().warnings, 'warning')
                  : 'passes'}
          </Cell>
          <Cell label="Read" trouble={!!r().failure}>
            {r().failure ? `failed ${r().failure!.at}` : (r().readLabel ?? '–')}
          </Cell>
          <Cell label="Latest rev">
            <Show when={c().latestRev} fallback="–">
              {(id) => <DocLink repo={r().name} id={id()} class="text-[0.8125rem]" />}
            </Show>
          </Cell>
        </TitleBlock>
      </Frame>

      <Show when={r().failure || r().issues.length}>
        <div class="mb-6 flex max-w-6xl flex-col gap-3">
          <RepoNotes failure={r().failure} readLabel={r().readLabel} issues={r().issues} all />
        </div>
      </Show>

      <Show when={!neverRead()}>
        <div class="grid max-w-6xl items-start gap-6 lg:grid-cols-2">
          <div class="flex flex-col gap-6">
            <Frame labelledby="specs">
              <SectionHead id="specs">Specs</SectionHead>
              <Show
                when={specs().length}
                fallback={<p class="px-3 pb-3 text-[0.8125rem] text-graphite-soft">No specs yet.</p>}
              >
                <ol class="border-t border-rule">
                  <For each={specs()}>
                    {(s) => (
                      <li class="border-b border-titleblock px-3 py-2 text-[0.8125rem] last:border-b-0">
                        <div class="flex flex-wrap items-baseline gap-x-2">
                          <DocLink repo={s.repo} id={s.id} />
                          <span class="font-medium">{s.title}</span>
                          <Show when={s.status !== 'active'}>
                            <span class="text-xs text-graphite-soft">({s.status})</span>
                          </Show>
                        </div>
                        <Show when={openFor(s.id).length}>
                          <ul class="mt-1 border-l border-rule pl-3">
                            <For each={openFor(s.id)}>
                              {(t) => (
                                <li class="flex items-baseline gap-2 text-xs">
                                  <DocLink repo={t.repo} id={t.id} />
                                  <span class="text-graphite-soft">{t.title}</span>
                                  <Show when={t.status === 'doing'}>
                                    <span class="font-semibold text-register">doing</span>
                                  </Show>
                                </li>
                              )}
                            </For>
                          </ul>
                        </Show>
                      </li>
                    )}
                  </For>
                </ol>
              </Show>
            </Frame>

            <Frame labelledby="decisions">
              <SectionHead id="decisions">Decisions</SectionHead>
              <Show
                when={decisions().length}
                fallback={<p class="px-3 pb-3 text-[0.8125rem] text-graphite-soft">No decisions recorded yet.</p>}
              >
                <ol class="border-t border-rule">
                  <For each={decisions()}>
                    {(d) => (
                      <li
                        class={[
                          'grid grid-cols-[5.25rem_1fr_auto] items-baseline gap-3 border-b border-titleblock px-3 py-1.5 text-[0.8125rem] last:border-b-0',
                          { 'revision-cloud': delta().has(key(d)) },
                        ]}
                      >
                        <RowId delta={delta().get(key(d))}>
                          <DocLink repo={d.repo} id={d.id} />
                        </RowId>
                        <span class={d.status === 'superseded' || d.status === 'rejected' ? 'text-graphite-soft' : undefined}>
                          {d.title}
                          <Show when={d.status !== 'accepted'}>
                            <span class="ml-1.5 text-xs text-graphite-soft">({d.status})</span>
                          </Show>
                          <Show when={d.supersedes.length}>
                            <span class="block text-xs text-graphite-soft">
                              supersedes <DocLinks repo={d.repo} ids={d.supersedes} has={has} />
                            </span>
                          </Show>
                          <Show when={delta().has(key(d))}>
                            <Changed />
                          </Show>
                        </span>
                        <span class="whitespace-nowrap text-xs text-graphite-soft">{d.dateLabel ?? '–'}</span>
                      </li>
                    )}
                  </For>
                </ol>
              </Show>
            </Frame>
          </div>

          <Frame labelledby="tickets">
            <SectionHead id="tickets">Open tickets</SectionHead>
            <Show
              when={live().length}
              fallback={<p class="px-3 pb-3 text-[0.8125rem] text-graphite-soft">No open tickets.</p>}
            >
              <ol class="border-t border-rule">
                <For each={live()}>{(t) => <TicketRow ticket={t} index={index()} delta={delta().get(key(t))} />}</For>
              </ol>
              <p class="px-3 py-2 text-xs">
                <a href={ticketsHref({ project: r().name })} class="text-register underline">
                  Filter these in Tickets
                </a>
              </p>
            </Show>
            <Show when={closed().length}>
              <details class="group border-t border-rule">
                <summary class="cursor-pointer px-3 py-2 text-xs text-graphite-soft hover:text-graphite">
                  {plural(closed().length, 'closed ticket')}
                </summary>
                <ol class="border-t border-titleblock">
                  <For each={closed()}>
                    {(t) => (
                      <li class="grid grid-cols-[5.25rem_1fr_auto] gap-3 border-b border-titleblock px-3 py-1.5 text-[0.8125rem] text-graphite-soft last:border-b-0">
                        <DocLink repo={t.repo} id={t.id} />
                        <span>{t.title}</span>
                        <span class="text-xs">{t.status}</span>
                      </li>
                    )}
                  </For>
                </ol>
              </details>
            </Show>
          </Frame>
        </div>
      </Show>
    </>
  );
}
