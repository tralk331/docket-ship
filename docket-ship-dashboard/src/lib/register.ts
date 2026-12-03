// The dashboard's data, as server functions: a plain call on the server,
// a typed fetch from the browser. query() caches it per page load.
import { query } from '@solidjs/router';

import { readAccess, readConnect, readOverview, readRegister } from '../server/register';

export const getOverview = query(async () => {
  'use server';
  return readOverview();
}, 'overview');

/** Every repo's docs, for the Tickets, Decisions and Project views. */
export const getRegister = query(async () => {
  'use server';
  return readRegister();
}, 'register');

/** Where the repos come from and, on the demo site, who is signed in. */
export const getAccess = query(async () => {
  'use server';
  return readAccess();
}, 'access');

/** The repos a demo visitor may pick from (D-0015). */
export const getConnect = query(async () => {
  'use server';
  return readConnect();
}, 'connect');
