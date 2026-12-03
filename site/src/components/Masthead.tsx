import { MastheadBar, Tab, Tabs } from '@docket-ship/ui';

import { DASHBOARD_URL, REPO_URL } from '../links';
import { paths } from '../router';

/** The site's masthead (docs/spec/site.md): the wordmark, then Docs, Dashboard and GitHub. */
export default function Masthead(props: { current?: 'Docs' }) {
  return (
    <MastheadBar home={paths()}>
      <Tabs label="Site">
        <Tab href="/docs/getting-started" current={props.current === 'Docs'}>
          Docs
        </Tab>
        <Tab href={DASHBOARD_URL}>Dashboard</Tab>
        <Tab href={REPO_URL}>GitHub</Tab>
      </Tabs>
    </MastheadBar>
  );
}
