import { Meta, Title } from '@solidjs/meta';
import { For, onSettled } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { BUTTON, ColumnHead, Label } from '@docket-ship/ui';

import CheckerDrawing from '../components/CheckerDrawing';
import CopyCommand from '../components/CopyCommand';
import Footer from '../components/Footer';
import HeroDrawing from '../components/HeroDrawing';
import Masthead from '../components/Masthead';
import { isFirstView, markShown } from '../first-view';
import { DASHBOARD_URL, PLUGIN_INSTALL, RELEASES_URL } from '../links';

// The home page (docs/spec/site.md): the hero drawing, then one framed sheet
// per section. The copy is site/COPY.md.

const WIDTH = 'mx-auto max-w-[84rem] px-5 md:px-8';
const LINK = 'font-medium text-register underline decoration-register/45 hover:decoration-current';
const CODE = 'font-mono text-[0.8125em]';
const LEAD = 'text-[1.25rem] font-medium leading-normal tracking-[-0.005em] md:text-[1.375rem]';

/**
 * One section of the page, drawn as a plan-chest drawer: the head band is
 * the drawer front, its label in a card holder. A drawer below the fold is
 * shut once the page is live and slides open when it comes into view
 * (App.css, `.drawer-*`). One already on screen, one scrolled past without
 * being seen, and every drawer on a later view, with reduced motion or
 * without scripts, is simply open.
 */
function Sheet(props: { id: string; label: string; animate: boolean; children: JSX.Element }) {
  let section: HTMLElement | undefined;
  onSettled(() => {
    const el = section;
    if (!el || !props.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.dataset.drawer = 'shut';
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.dataset.drawer = 'open';
        // Jumped past (an anchor, End, a fast flick): open it without motion.
        else if (entry.boundingClientRect.top < 0) el.dataset.drawer = 'open-still';
        else return;
        watch.disconnect();
      },
      { rootMargin: '0px 0px -25% 0px' },
    );
    watch.observe(el);
    return () => watch.disconnect();
  });
  return (
    <section ref={(el) => (section = el)} aria-labelledby={props.id} class="mt-12 md:mt-16">
      <div class="relative z-10 flex h-12 items-center border-[1.5px] border-graphite bg-titleblock px-5 md:px-8">
        <h2 id={props.id} class="drawer-card">
          <Label class="text-[0.8125rem]!">{props.label}</Label>
        </h2>
      </div>
      <div class="drawer-cavity">
        <div class="drawer-sheet bg-sheet px-5 py-7 md:px-8 md:py-10">{props.children}</div>
      </div>
    </section>
  );
}

/** A ruled set of facts in a row: the doc kinds, the dashboard's three facts. */
function Facts(props: { children: JSX.Element; class?: string }) {
  return (
    <dl class={['grid grid-cols-[minmax(0,1fr)] gap-px border-y border-rule bg-rule', props.class]}>
      {props.children}
    </dl>
  );
}

function Fact(props: { label: string; children: JSX.Element; foot?: JSX.Element }) {
  return (
    <div class="flex flex-col bg-sheet px-4 py-4 md:px-5">
      <dt>
        <Label>{props.label}</Label>
      </dt>
      <dd class="mt-1.5 flex flex-1 flex-col text-[0.9375rem] leading-relaxed">
        {props.children}
        {props.foot && <span class="mt-auto pt-3 font-mono text-xs text-graphite-soft">{props.foot}</span>}
      </dd>
    </div>
  );
}

/** What check catches, one row each; a row is a function so it renders in place. */
const CATCHES: (() => JSX.Element)[] = [
  () => "A ticket blocked by a ticket that doesn't exist.",
  () => 'A spec that still cites a superseded decision.',
  () => 'An accepted decision that was edited instead of replaced.',
  () => 'A decision that shapes a spec the spec never cites.',
  () => (
    <>
      A code comment that names <code class={CODE}>D-0042</code> when there is no <code class={CODE}>D-0042</code>.
    </>
  ),
  () => 'A spec that names a file or function the code no longer has.',
  () => 'A spec that talks about status or history ("not built yet", "previously").',
];

const SKILLS = [
  { name: '/decide', does: 'Records a decision and updates every spec it affects in the same change.' },
  {
    name: '/ticket',
    does: 'Opens, starts, assigns, closes and drops tickets. Before closing, it checks the "Done when" list against the code.',
  },
  {
    name: '/docs-audit',
    does: "Reads the specs against the code and reports what the checker can't see, such as a route that behaves differently from its spec.",
  },
  {
    name: '/docs-migrate',
    does: 'Turns an existing docs folder, ADRs or a long README into specs, decisions and tickets.',
  },
];

const FIRST_COMMANDS = `docket-ship init
docket-ship new decision "Use Postgres" --affects storage
docket-ship check`;

export default function Home() {
  const first = isFirstView();
  onSettled(() => markShown());
  return (
    <>
      <Title>docket-ship: your repo is the tracker</Title>
      <Meta
        name="description"
        content="docket-ship keeps specs, decisions and tickets as markdown in your git repo and checks that they agree with each other and with the code."
      />
      <Masthead />
      <main>
        <section
          aria-labelledby="hero"
          class={[
            WIDTH,
            'grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 pt-10 md:pt-14 xl:overflow-clip xl:pb-2 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]',
          ]}
        >
          <div class="max-w-[40rem] xl:pt-6">
            <h1
              id="hero"
              class="text-[2.75rem] font-bold leading-[1.02] tracking-[-0.03em] md:text-[3.5rem] xl:text-[3.75rem]"
            >
              Your repo is the tracker.
            </h1>
            <p class="mt-5 text-[1.0625rem] leading-relaxed">
              docket-ship keeps your specs, decisions and tickets as markdown files in the project's git repo, and
              checks that they agree with each other and with the code. Claude reads them before it writes code. Your
              team sees every project on one dashboard.
            </p>
            <p class="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a href="/docs/getting-started" class={[BUTTON, 'px-5! py-2.5! text-[0.9375rem]!']}>
                Get started
              </a>
              <a href={DASHBOARD_URL} class={LINK}>
                See the dashboard
              </a>
            </p>
          </div>
          <HeroDrawing still={!first} />
        </section>

        <div class={WIDTH}>
          <Sheet animate={first} id="problem" label="The problem">
            <div class="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-5 lg:grid-cols-2">
              <p class={[LEAD, 'max-w-[34ch]']}>
                On most projects it's hard to tell what is in progress and what is left. Decisions get made in a meeting
                or a chat thread and then lost, and later nobody can say why the code works the way it does.
              </p>
              <p class="max-w-[60ch] text-[1.0625rem] leading-relaxed lg:pt-1.5">
                The tracker is part of the problem. It keeps work in a database next to the code, the design lives
                somewhere else again, and over time they stop matching. docket-ship keeps all of it in the repo. A
                decision lands in the same commit as the code it caused, <code class={CODE}>git log</code> is the
                history, and a branch carries its own tickets.
              </p>
            </div>
          </Sheet>

          <Sheet animate={first} id="model" label="Three kinds of doc">
            <p class={[LEAD, 'max-w-[44ch]']}>
              Docs go stale when one file has to hold the design, its history and the to-do list. docket-ship gives each
              of those its own kind of doc.
            </p>
            <Facts class="mt-8 md:grid-cols-3">
              <Fact label="Spec" foot="docs/spec/orders.md">
                How the system works today. Edited in place, so it is always current.
              </Fact>
              <Fact label="Decision" foot="D-0014">
                One choice: the context, what was chosen, and what follows. Frozen once accepted. To change course,
                write a new one that supersedes it.
              </Fact>
              <Fact label="Ticket" foot="T-0031">
                Work that isn't done yet: features, bugs, missing tests, open questions. Closed with one line on what
                shipped.
              </Fact>
            </Facts>
            <p class="mt-8 max-w-[68ch] text-[1.0625rem] leading-relaxed">
              They link by id. A spec cites the decision behind each choice, like{' '}
              <code class={CODE}>Orders take no payment. [D-0014]</code>, and a ticket lists the specs it builds.{' '}
              <code class={CODE}>docs/INDEX.md</code> lists every doc in one line, so an agent reads the index and opens
              only what it needs.
            </p>
            <p class="mt-5">
              <a href="/docs/doc-model" class={LINK}>
                How the doc model works
              </a>
            </p>
          </Sheet>

          <Sheet animate={first} id="checker" label="What check catches">
            <div class="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-2">
              <div>
                <p class={[LEAD, 'max-w-[40ch]']}>
                  <code class="font-mono text-[0.85em]">docket-ship check</code> reads every doc and prints one line per
                  problem, with the file and line. It exits 1 on errors, so it can fail a build.
                </p>
                <div class="mt-8">
                  <CheckerDrawing />
                </div>
              </div>
              <div>
                <ul class="border-b border-titleblock">
                  <For each={CATCHES}>
                    {(item) => (
                      <li class="border-t border-titleblock py-3 text-[0.9375rem] leading-relaxed first:border-rule">
                        {item()}
                      </li>
                    )}
                  </For>
                </ul>
                <p class="mt-5">
                  <a href="/docs/checks" class={LINK}>
                    Every rule check applies
                  </a>
                </p>
              </div>
            </div>
          </Sheet>

          <Sheet animate={first} id="claude-code" label="Built for Claude Code">
            <div class="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-2">
              <div>
                <p class={LEAD}>One command installs the plugin:</p>
                <div class="mt-4">
                  <CopyCommand command={PLUGIN_INSTALL} label="Copy the plugin install command" />
                </div>
                <p class="mt-6 max-w-[60ch] text-[1.0625rem] leading-relaxed">
                  It adds four skills and a hook. The hook runs the checker after every doc edit and only speaks up when
                  something is wrong, so Claude fixes it in the same turn.
                </p>
                <p class="mt-4 max-w-[60ch] text-[1.0625rem] leading-relaxed">
                  You can also just say what happened. "We decided orders take no payment in v1" is enough for Claude to
                  record it.
                </p>
                <p class="mt-5">
                  <a href="/docs/plugin" class={LINK}>
                    Using the plugin
                  </a>
                </p>
              </div>
              <div>
                <ColumnHead class="hidden sm:grid sm:grid-cols-[8.5rem_minmax(0,1fr)]">
                  <Label>Skill</Label>
                  <Label>Does</Label>
                </ColumnHead>
                <dl>
                  <For each={SKILLS}>
                    {(skill) => (
                      <div class="grid gap-x-3 gap-y-1 border-b border-titleblock px-3 py-3 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
                        <dt class="font-mono text-[0.8125rem] font-medium">{skill.name}</dt>
                        <dd class="text-[0.9375rem] leading-relaxed">{skill.does}</dd>
                      </div>
                    )}
                  </For>
                </dl>
              </div>
            </div>
          </Sheet>

          <Sheet animate={first} id="dashboard" label="The dashboard">
            <div class="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
              <div>
                <p class={[LEAD, 'max-w-[44ch]']}>
                  A checkout shows one project. The dashboard reads all of your team's repos and answers four questions
                  across them: what is open, what is in progress, what is blocked, and what was decided recently.
                </p>
                <p class="mt-4 max-w-[60ch] text-[1.0625rem] leading-relaxed">
                  Leads and PMs see the state of every project without git or a terminal.
                </p>
                <Facts class="mt-8 sm:grid-cols-3">
                  <Fact label="Read-only">It never writes to a repo, so it can't disagree with one.</Fact>
                  <Fact label="Self-hosted">Run it on your own machine or server.</Fact>
                  <Fact label="No accounts">Nothing to sign into, and no database of its own.</Fact>
                </Facts>
                <p class="mt-8 flex flex-wrap gap-x-6 gap-y-2">
                  <a href={DASHBOARD_URL} class={LINK}>
                    Open the demo dashboard
                  </a>
                  <a href="/docs/dashboard" class={LINK}>
                    Host your own
                  </a>
                </p>
                <p class="mt-3 max-w-[60ch] text-sm leading-relaxed text-graphite-soft">
                  The demo shows your own repos. Sign in with GitHub and pick the ones to show. It only asks for read
                  access.
                </p>
              </div>
              <figure>
                <img
                  src="/images/dashboard-overview.webp"
                  width="640"
                  height="750"
                  loading="lazy"
                  decoding="async"
                  alt="The dashboard's overview: docket-ship's register with 2 open tickets, 1 in progress, 0 blocked, the check passing, and its latest decisions and changed tickets."
                  class="block h-auto w-full border-[1.5px] border-graphite"
                />
                <figcaption class="mt-2 text-xs text-graphite-soft">
                  The overview of docket-ship's own docs, read from this repo.
                </figcaption>
              </figure>
            </div>
          </Sheet>

          <Sheet animate={first} id="install" label="Install">
            <div class="grid grid-cols-[minmax(0,1fr)] gap-px bg-titleblock md:grid-cols-2">
              <div class="bg-sheet pb-8 md:pr-8">
                <h3 class="text-lg font-semibold">In Claude Code</h3>
                <div class="mt-3">
                  <CopyCommand command={PLUGIN_INSTALL} label="Copy the plugin install command" />
                </div>
                <p class="mt-3 max-w-[56ch] text-[0.9375rem] leading-relaxed">
                  The plugin downloads the binary it needs and checks it against published SHA-256 sums.
                </p>
              </div>
              <div class="bg-sheet pt-8 md:pl-8 md:pt-0">
                <h3 class="text-lg font-semibold">Anywhere else</h3>
                <p class="mt-3 max-w-[56ch] text-[0.9375rem] leading-relaxed">
                  One binary with no dependencies, for macOS, Linux and Windows. Download it from the{' '}
                  <a href={RELEASES_URL} class={LINK}>
                    latest release
                  </a>
                  , or build it with <code class={CODE}>cargo install docket-ship</code>.
                </p>
              </div>
            </div>
            <p class="mt-8 text-[0.9375rem]">Then, in a project:</p>
            <pre
              tabindex="0"
              class="mt-3 overflow-x-auto border border-titleblock bg-film px-4 py-3 font-mono text-[0.8125rem] leading-relaxed"
            >
              <code>{FIRST_COMMANDS}</code>
            </pre>
            <p class="mt-7">
              <a href="/docs/getting-started" class={[BUTTON, 'px-5! py-2.5! text-[0.9375rem]!']}>
                Read the getting started guide
              </a>
            </p>
          </Sheet>
        </div>
      </main>
      <Footer />
    </>
  );
}
