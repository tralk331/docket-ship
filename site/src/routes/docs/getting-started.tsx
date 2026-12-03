import { Meta, Title } from '@solidjs/meta';
import { PageHead } from '@docket-ship/ui';

import Masthead from '../../components/Masthead';

// A stub until the docs pages are built from site/COPY.md.
export default function GettingStarted() {
  return (
    <>
      <Title>Getting started · docket-ship</Title>
      <Meta
        name="description"
        content="Set up docket-ship in a project and write a first spec, decision and ticket."
      />
      <Masthead current="Docs" />
      <main class="mx-auto max-w-[72rem] px-5 py-10 md:px-8">
        <PageHead title="Getting started" />
        <p class="max-w-[68ch] text-[0.9375rem] leading-relaxed">
          This guide sets up docket-ship in a project and walks through a first spec, decision and ticket.
        </p>
      </main>
    </>
  );
}
