import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { httpStatus } from '@solidjs/web';

import { paths } from '../router';

// The catch-all route. httpStatus() sets the response status during SSR
// (a no-op in the browser); it runs in preload so the status code is set
// before the response head flushes.
export const route = {
  preload: () => httpStatus(404),
} satisfies RouteDefinition;

export default function NotFound() {
  return (
    <main class="p-8">
      <Title>Not found - docket-ship</Title>
      <h1 class="text-2xl font-semibold">Page not found</h1>
      <p class="mt-2">
        <a class="underline" href={paths()}>
          Back to the start
        </a>
      </p>
    </main>
  );
}
