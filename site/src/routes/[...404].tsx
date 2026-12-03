import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { httpStatus } from '@solidjs/web';

import Masthead from '../components/Masthead';
import { paths } from '../router';

// The catch-all route. httpStatus() sets the status when the page renders on
// the server; scripts/prerender.mjs writes it to 404.html.
export const route = {
  preload: () => httpStatus(404),
} satisfies RouteDefinition;

export default function NotFound() {
  return (
    <>
      <Title>Not found · docket-ship</Title>
      <Masthead />
      <main class="mx-auto max-w-[72rem] px-5 py-10 md:px-8">
        <h1 class="text-2xl font-semibold tracking-[-0.01em]">No such page</h1>
        <p class="mt-2 text-sm text-graphite-soft">
          Nothing lives at this address.{' '}
          <a href={paths()} class="font-medium text-register underline">
            Go to the home page
          </a>
        </p>
      </main>
    </>
  );
}
