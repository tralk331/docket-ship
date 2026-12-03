import { Title } from '@solidjs/meta';
import { useParams, type RouteDefinition } from '@solidjs/router';
import { createMemo, For, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { Cell, Frame, Label, PageHead, TitleBlock } from '@docket-ship/ui';

import Masthead from '../../../components/Masthead';
import { ChangeLine, DocLink, readMeta } from '../../../components/parts';
import { HoldChain, Labels } from '../../../components/TicketRow';
import { projectHref, projectsHref, ticketsHref } from '../../../lib/links';
import { docIndex, findDoc, findRepo, heldBy, holds, isLive, reverseLinks } from '../../../lib/model';
import type { Doc, Repo } from '../../../lib/overview-types';
import { getRegister } from '../../../lib/register';
import { createChangeMarks } from '../../../lib/use-changes';

export const route = {
  preload: () => void getRegister(),
} satisfies RouteDefinition;

const TYPE_LABEL = { spec: 'Spec', decision: 'Decision', ticket: 'Ticket' } as const;

const trailLink = 'text-register underline';

export default function DocPage() {
  const params = useParams<{ name: string; id: string }>();
  const register = createMemo(() => getRegister());
  const repo = createMemo(() => findRepo(register().repos, params.name));
  const doc = createMemo(() => {
    const r = repo();
    return r ? findDoc(r, params.id) : undefined;
  });
  const meta = () => readMeta(register().repos.length, register().intervalMinutes);

  return (
    <>
      <Title>{doc() ? `${doc()!.id} ${doc()!.title}` : 'Not found'} · docket-ship</Title>
      <Masthead current="Projects" meta={meta()} />
      <main class="px-5 pb-12 pt-6 md:px-8">
        <Show
          when={repo() && doc() ? { repo: repo()!, doc: doc()! } : undefined}
          fallback={
            <>
              <PageHead
                title="Not found"
                trail={
                  <>
                    <a href={projectsHref()} class={trailLink}>
                      Projects
                    </a>
                    <Show when={repo()}>
                      {(r) => (
                        <>
                          {' / '}
                          <a href={projectHref(r().name)} class={trailLink}>
                            {r().name}
                          </a>
                        </>
                      )}
                    </Show>
                  </>
                }
              />
              <p class="max-w-2xl border-[1.5px] border-graphite bg-sheet p-5 text-sm">
                <Show
                  when={repo()}
                  fallback={
                    <>
                      The dashboard config has no repository named{' '}
                      <span class="font-mono text-xs">{params.name}</span>.
                    </>
                  }
                >
                  {(r) => (
                    <>
                      {r().name} has no spec, decision or ticket <span class="font-mono text-xs">{params.id}</span>.
                      It may have been renamed or removed since the link was made.
                    </>
                  )}
                </Show>
              </p>
            </>
          }
        >
          {(found) => <DocBody repo={found().repo} doc={found().doc} />}
        </Show>
      </main>
    </>
  );
}

/** One relation: a label and the docs on the other end, each with its title and status. */
function Relation(props: { label: string; children: JSX.Element }) {
  return (
    <div class="grid gap-x-4 gap-y-0.5 border-b border-titleblock px-3 py-2 last:border-b-0 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <dt class="pt-px">
        <Label>{props.label}</Label>
      </dt>
      <dd class="flex min-w-0 flex-col gap-0.5 text-[0.8125rem]">{props.children}</dd>
    </div>
  );
}

function DocItem(props: { repo: string; id: string; index: Map<string, Doc> }) {
  const d = () => props.index.get(props.id);
  return (
    <span class="flex min-w-0 items-baseline gap-2">
      <DocLink repo={props.repo} id={props.id} exists={!!d()} class="shrink-0" />
      <Show when={d()} fallback={<span class="text-xs text-graphite-soft">not in this repository</span>}>
        {(doc) => (
          <>
            <span class={['min-w-0', !isCurrent(doc()) && 'text-graphite-soft']}>
              {doc().title} <span class="ml-1 whitespace-nowrap text-xs text-graphite-soft">{doc().status}</span>
            </span>
          </>
        )}
      </Show>
    </span>
  );
}

/** Live tickets, accepted decisions and active or draft specs read as current. */
function isCurrent(d: Doc) {
  if (d.type === 'ticket') return isLive(d);
  if (d.type === 'decision') return d.status === 'accepted' || d.status === 'proposed';
  return d.status !== 'retired';
}

function Items(props: { repo: string; ids: string[]; index: Map<string, Doc> }) {
  return <For each={props.ids}>{(id) => <DocItem repo={props.repo} id={id} index={props.index} />}</For>;
}

const ids = (docs: Doc[]) => docs.map((d) => d.id);
const uniq = (xs: string[]) => [...new Set(xs)];

function DocBody(props: { repo: Repo; doc: Doc }) {
  const d = () => props.doc;
  const index = createMemo(() => docIndex(props.repo));
  const has = (id: string) => index().has(id);
  const back = createMemo(() => reverseLinks(props.doc, props.repo));
  const chain = createMemo(() => holds(props.doc, index()));
  // Ids the relations above already list; Cites and Cited by show the rest.
  const listed = createMemo(
    () =>
      new Set([
        ...d().blockedBy,
        ...d().specs,
        ...d().decisions,
        ...d().supersedes,
        ...d().affects,
        ...d().tickets,
        ...(d().supersededBy ? [d().supersededBy!] : []),
        ...ids(back().blocks),
        ...ids(back().followedBy),
        ...ids(back().affectedBy),
        ...ids(back().implementedBy),
      ]),
  );
  const cites = () => d().cites.filter((id) => !listed().has(id));
  const citedBy = () => ids(back().citedBy).filter((id) => !listed().has(id));
  const finishedBlockers = () => d().blockedBy.filter((id) => !heldBy(d(), index()).includes(id));

  const marks = createChangeMarks(() => [props.repo]);
  const changed = () => marks.changed().has(`${d().repo}/${d().id}`);

  return (
    <>
      <PageHead
        title={d().title}
        trail={
          <>
            <a href={projectsHref()} class={trailLink}>
              Projects
            </a>
            {' / '}
            <a href={projectHref(d().repo)} class={trailLink}>
              {d().repo}
            </a>
          </>
        }
      >
        <span>
          {TYPE_LABEL[d().type]} <span class="font-mono text-xs text-graphite">{d().id}</span>
        </span>
        <Show when={changed()}>
          <ChangeLine
            n={1}
            text={marks.mode() === 'visit' ? 'Changed since your last visit' : 'Decided in the last 7 days'}
          />
        </Show>
      </PageHead>

      <div class="flex max-w-4xl flex-col gap-6">
        <Frame labelledby="doc-block">
          <h2 id="doc-block" class="sr-only">
            Header
          </h2>
          <TitleBlock class="grid-cols-2 sm:grid-cols-4">
            <Cell label="Status">
              {d().status || '–'}
              <Show when={d().type === 'ticket' && heldBy(d(), index()).length > 0}>
                {' · '}
                <span class="text-revision">held</span>
              </Show>
            </Cell>
            <Show when={d().type === 'ticket'}>
              <Cell label="Priority" trouble={d().priority === 'urgent'}>
                {d().priority}
              </Cell>
              <Cell label="Assignee">
                <Show when={d().assignee} fallback={<span class="text-graphite-soft">unassigned</span>}>
                  {(who) => (
                    <a href={ticketsHref({ assignee: who() })} class="text-graphite underline decoration-rule">
                      @{who()}
                    </a>
                  )}
                </Show>
              </Cell>
            </Show>
            <Show when={d().type === 'decision'}>
              <Cell label="Date">{d().dateLabel ?? d().date ?? '–'}</Cell>
              <Show when={d().recordedLabel}>{(label) => <Cell label="Recorded">{label()}</Cell>}</Show>
              <Cell label="Superseded by">
                <Show when={d().supersededBy} fallback="–">
                  {(by) => <DocLink repo={d().repo} id={by()} exists={has(by())} class="text-[0.8125rem]" />}
                </Show>
              </Cell>
            </Show>
            <Show when={d().type === 'spec'}>
              <Cell label="Open tickets" count>
                {back().implementedBy.filter(isLive).length}
              </Cell>
              <Cell label="Decisions" count>
                {back().affectedBy.length}
              </Cell>
            </Show>
            <Cell label="Project">
              <a href={projectHref(d().repo)} class="text-graphite underline decoration-rule">
                {d().repo}
              </a>
            </Cell>
          </TitleBlock>
          <Show when={d().summary}>
            {(summary) => (
              <div class="border-t-[1.5px] border-graphite px-3 py-3">
                <p class="max-w-[68ch] text-[0.9375rem] leading-relaxed">{summary()}</p>
              </div>
            )}
          </Show>
        </Frame>

        <Frame labelledby="doc-links">
          <h2 id="doc-links" class="px-3 pb-1 pt-3">
            <Label>Links</Label>
          </h2>
          <dl class="border-t border-rule">
            {/* Tickets */}
            <Show when={chain().length}>
              <Relation label="Held by">
                <For each={chain()}>
                  {(hold) => (
                    <span class="text-xs">
                      <HoldChain repo={d().repo} hold={hold} has={has} bare />
                    </span>
                  )}
                </For>
              </Relation>
            </Show>
            <Show when={finishedBlockers().length}>
              <Relation label="Was blocked by">
                <Items repo={d().repo} ids={finishedBlockers()} index={index()} />
              </Relation>
            </Show>
            <Show when={d().specs.length}>
              <Relation label="Implements">
                <Items repo={d().repo} ids={d().specs} index={index()} />
              </Relation>
            </Show>
            <Show when={d().decisions.length}>
              <Relation label="Follows">
                <Items repo={d().repo} ids={d().decisions} index={index()} />
              </Relation>
            </Show>
            <Show when={back().blocks.length}>
              <Relation label="Holds up">
                <Items repo={d().repo} ids={ids(back().blocks)} index={index()} />
              </Relation>
            </Show>
            <Show when={d().labels.length}>
              <Relation label="Labels">
                <span class="flex flex-wrap gap-1.5">
                  <Labels labels={d().labels} />
                </span>
              </Relation>
            </Show>

            {/* Decisions */}
            <Show when={d().supersedes.length}>
              <Relation label="Supersedes">
                <Items repo={d().repo} ids={d().supersedes} index={index()} />
              </Relation>
            </Show>
            <Show when={d().affects.length}>
              <Relation label="Affects">
                <Items repo={d().repo} ids={d().affects} index={index()} />
              </Relation>
            </Show>
            <Show when={uniq([...d().tickets, ...ids(back().followedBy)]).length}>
              <Relation label="Carried out by">
                <Items repo={d().repo} ids={uniq([...d().tickets, ...ids(back().followedBy)])} index={index()} />
              </Relation>
            </Show>

            {/* Specs */}
            <Show when={back().affectedBy.length}>
              <Relation label="Decided by">
                <Items repo={d().repo} ids={ids(back().affectedBy)} index={index()} />
              </Relation>
            </Show>
            <Show when={back().implementedBy.length}>
              <Relation label="Implemented by">
                <Items repo={d().repo} ids={ids(back().implementedBy)} index={index()} />
              </Relation>
            </Show>

            <Show when={cites().length}>
              <Relation label={listed().size ? 'Also cites' : 'Cites'}>
                <Items repo={d().repo} ids={cites()} index={index()} />
              </Relation>
            </Show>
            <Show when={citedBy().length}>
              <Relation label={listed().size ? 'Also cited by' : 'Cited by'}>
                <Items repo={d().repo} ids={citedBy()} index={index()} />
              </Relation>
            </Show>

            <Relation label="File">
              <span class="flex flex-wrap items-baseline gap-x-3">
                <span class="break-all font-mono text-xs">{d().path || '–'}</span>
                <Show when={d().fileUrl}>
                  {(url) => (
                    <a href={url()} target="_blank" rel="noopener noreferrer" class="text-register underline">
                      View file<span class="sr-only"> (opens the repository's site in a new tab)</span>
                    </a>
                  )}
                </Show>
              </span>
            </Relation>
          </dl>
        </Frame>
      </div>
    </>
  );
}
