import { Wordmark } from '@docket-ship/ui';

import { DASHBOARD_URL, LICENSE_URL, RELEASES_URL, REPO_URL, VERSION } from '../links';

const LINK = 'text-graphite no-underline hover:underline';

/** The site's footer: the release it describes and where everything lives. */
export default function Footer() {
  return (
    <footer class="mt-16 border-t-2 border-graphite bg-sheet">
      <div class="mx-auto flex max-w-[84rem] flex-wrap items-baseline gap-x-8 gap-y-3 px-5 py-6 text-sm md:px-8">
        <p class="flex items-baseline gap-3">
          <Wordmark href="/" />
          <span class="font-mono text-xs text-graphite-soft">v{VERSION}</span>
        </p>
        <nav aria-label="Footer">
          <ul class="flex flex-wrap gap-x-5 gap-y-2">
            <li>
              <a href="/docs" class={LINK}>
                Docs
              </a>
            </li>
            <li>
              <a href={DASHBOARD_URL} class={LINK}>
                Dashboard
              </a>
            </li>
            <li>
              <a href={REPO_URL} class={LINK}>
                GitHub
              </a>
            </li>
            <li>
              <a href={RELEASES_URL} class={LINK}>
                Releases
              </a>
            </li>
            <li>
              <a href={LICENSE_URL} class={LINK}>
                MIT license
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
