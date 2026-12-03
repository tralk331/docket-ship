import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { createMemo, For, Match, Show, Switch } from 'solid-js';
import { ColumnHead, Frame, Label, PageHead } from '@docket-ship/ui';

import Masthead from '../components/Masthead';
import { GitHubNote, loginOf } from '../components/parts';
import type { Access } from '../lib/overview-types';
import { getConnect } from '../lib/register';

// The demo site's repo picker (D-0015): every repo the visitor can read
// through the GitHub App's installations, the chosen ones ticked. The form
// posts to /auth/repos, which stores the choice in the session cookie.

export const route = {
  preload: () => void getConnect(),
} satisfies RouteDefinition;

const installUrlOf = (access: Access) => (access.source === 'github' ? access.installUrl : '');

export default function Connect() {
  const connect = createMemo(() => getConnect());

  return (
    <>
      <Title>Repositories · docket-ship</Title>
      <Masthead current="Repositories" />
      <main class="px-5 pb-12 pt-6 md:px-8">
        <PageHead title="Repositories">
          <span>Pick up to {connect().maxRepos} repositories to show</span>
        </PageHead>

        <Switch
          fallback={
            <form method="post" action="/auth/repos" class="max-w-3xl">
              <For each={connect().installations}>
                {(inst) => (
                  <Frame class="mb-5" labelledby={`inst-${inst.account}`}>
                    <ColumnHead class="flex border-t-0">
                      <h2 id={`inst-${inst.account}`}>
                        <Label>{inst.account}</Label>
                      </h2>
                    </ColumnHead>
                    <Show
                      when={inst.repos.length}
                      fallback={<p class="px-4 py-3 text-sm text-graphite-soft">The app can read no repositories here.</p>}
                    >
                      <ul>
                        <For each={inst.repos}>
                          {(repo) => (
                            <li class="border-t border-titleblock first:border-t-0">
                              <label class="flex cursor-pointer items-baseline gap-3 px-4 py-2.5 text-sm transition-colors duration-150 hover:bg-film">
                                <input
                                  type="checkbox"
                                  name="repo"
                                  value={repo.fullName}
                                  checked={repo.chosen}
                                  class="size-4 translate-y-0.5 accent-register"
                                />
                                <span class="font-medium">{repo.repo}</span>
                                <span class="font-mono text-xs text-graphite-soft">{repo.branch}</span>
                                <Show when={repo.private}>
                                  <span class="text-xs text-graphite-soft">private</span>
                                </Show>
                              </label>
                            </li>
                          )}
                        </For>
                      </ul>
                    </Show>
                  </Frame>
                )}
              </For>

              <Show when={!connect().installations.length}>
                <p class="mb-5 max-w-2xl border-[1.5px] border-graphite bg-sheet p-5 text-sm">
                  The docket-ship app is not installed on any account you can see yet. Install it on the
                  repositories to show, or ask an admin of your organization to.
                </p>
              </Show>

              <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
                <Show when={connect().installations.length}>
                  <button
                    type="submit"
                    class="cursor-pointer rounded-[3px] bg-register px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-graphite"
                  >
                    Show these repositories
                  </button>
                </Show>
                <a href={installUrlOf(connect().access)} rel="external" class="text-sm text-register underline">
                  Install the app on more repositories
                </a>
              </div>
              <p class="mt-4 max-w-2xl text-xs text-graphite-soft">
                The choice is kept in this browser's sign-in cookie, not on the server. Each repository needs a{' '}
                <span class="font-mono">docket-ship.cfg</span> at its root; its default branch is read.
              </p>
            </form>
          }
        >
          <Match when={connect().access.source === 'config'}>
            <p class="max-w-2xl border-[1.5px] border-graphite bg-sheet p-5 text-sm">
              This dashboard shows the repositories listed in its config file.
            </p>
          </Match>
          <Match when={!loginOf(connect().access)}>
            <GitHubNote login={null} />
          </Match>
          <Match when={connect().error}>
            {(error) => (
              <p class="max-w-2xl border-[1.5px] border-revision bg-sheet p-5 text-sm">
                {error()} <a href="/connect" class="text-register underline">Try again</a>
              </p>
            )}
          </Match>
        </Switch>
      </main>
    </>
  );
}
