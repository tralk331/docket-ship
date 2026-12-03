import { Meta, Title } from '@solidjs/meta';
import { BUTTON, Frame, Label } from '@docket-ship/ui';

import Masthead from '../components/Masthead';
import { DASHBOARD_URL } from '../links';

// Real output of `docket-ship check` (v0.5.0) on the getting started
// example with two mistakes in it.
const CHECK_OUTPUT = `$ docket-ship check
docs/spec/orders.md:1: warning: D-0001 affects this spec but is not cited in it
docs/work/T-0001-build-the-order-form.md:1: error: 'blocked_by' lists T-0009, which is not a known ticket
docket-ship: 1 error, 1 warning in 3 docs`;

export default function Home() {
  return (
    <>
      <Title>docket-ship: your repo is the tracker</Title>
      <Meta
        name="description"
        content="docket-ship keeps specs, decisions and tickets as markdown in your git repo and checks that they agree with each other and with the code."
      />
      <Masthead />
      <main class="mx-auto max-w-[72rem] px-5 py-10 md:px-8">
        <section aria-labelledby="hero" class="grid items-start gap-8 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <h1 id="hero" class="text-[2.5rem] font-semibold leading-tight tracking-[-0.02em]">
              Your repo is the tracker.
            </h1>
            <p class="mt-4 max-w-[60ch] text-[0.9375rem] leading-relaxed">
              docket-ship keeps your specs, decisions and tickets as markdown files in the project's git repo, and
              checks that they agree with each other and with the code. Claude reads them before it writes code. Your
              team sees every project on one dashboard.
            </p>
            <p class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a href="/docs/getting-started" class={BUTTON}>
                Get started
              </a>
              <a href={DASHBOARD_URL} class="text-sm font-medium text-register underline">
                See the dashboard
              </a>
            </p>
          </div>
          <Frame labelledby="check-head">
            <h2 id="check-head" class="px-3 pb-1 pt-3">
              <Label>Check</Label>
            </h2>
            <pre class="overflow-x-auto bg-film px-3 py-3 font-mono text-xs leading-relaxed">
              <code>{CHECK_OUTPUT}</code>
            </pre>
            <p class="px-3 py-2 text-xs text-graphite-soft">
              The checker runs after every doc edit in Claude Code, and in CI.
            </p>
          </Frame>
        </section>
      </main>
    </>
  );
}
