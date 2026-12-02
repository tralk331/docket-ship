import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { httpStatus } from '@solidjs/web';

import Masthead from '../components/Masthead';
import { paths } from '../router';

// The catch-all route. httpStatus() sets the response status during SSR
// (a no-op in the browser); it runs in preload so the status code is set
// before the response head flushes.
export const route = {
  preload: () => httpStatus(404),
} satisfies RouteDefinition;

export default function NotFound() {
  return (
    <>
      <Title>Not found · docket-ship</Title>
      <Masthead />
      <main class="px-5 pt-6 md:px-8">
        <h1 class="text-2xl font-semibold tracking-[-0.01em]">No such page</h1>
        <p class="mt-2 text-sm text-graphite-soft">
          This view does not exist.{' '}
          <a href={paths()} class="font-medium text-register underline">
            Go to the register
          </a>
        </p>
      </main>
    </>
  );
}
