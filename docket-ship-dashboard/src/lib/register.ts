// The dashboard's data, as server functions: a plain call on the server,
// a typed fetch from the browser. query() caches it per page load.
import { query } from '@solidjs/router';

import { readOverview, readRegister } from '../server/register';

export const getOverview = query(async () => {
  'use server';
  return readOverview();
}, 'overview');

/** Every repo's docs, for the Tickets, Decisions and Project views. */
export const getRegister = query(async () => {
  'use server';
  return readRegister();
}, 'register');
