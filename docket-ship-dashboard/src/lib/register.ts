// The overview's data, as a server function: a plain call on the server,
// a typed fetch from the browser. query() caches it per page load.
import { query } from '@solidjs/router';

import { readOverview } from '../server/register';

export const getOverview = query(async () => {
  'use server';
  return readOverview();
}, 'overview');
