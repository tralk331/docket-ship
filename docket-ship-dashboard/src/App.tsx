import { Title } from '@solidjs/meta';
import { Loading } from 'solid-js';
// Typed client env, validated and baked in at build time (see env.ts).
import { env } from 'virtual:solid-env/client';
import { Router } from './router';
import './App.css';

export default function App() {
  return (
    <Router>
      {(props) => (
        <>
          <Title>{env.VITE_APP_NAME}</Title>
          <Loading
            fallback={<p class="px-8 py-6 text-sm text-graphite-soft">Reading repositories…</p>}
          >
            {props.children}
          </Loading>
        </>
      )}
    </Router>
  );
}
