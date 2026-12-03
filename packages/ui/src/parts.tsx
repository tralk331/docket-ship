// The Drawing Register's generic parts: the condensed label, title blocks,
// section and column heads, the sheet frame, page heads and the wordmark.
// Nothing here knows about docs, repos or access; that stays in the apps.
import { Show } from 'solid-js';
import type { JSX } from '@solidjs/web';

export function Label(props: { children: JSX.Element; class?: string }) {
  return (
    <span
      class={[
        'font-stretch-condensed text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-graphite-soft',
        props.class,
      ]}
    >
      {props.children}
    </span>
  );
}

/** A title block: a ruled grid of labelled cells. */
export function TitleBlock(props: { children: JSX.Element; class?: string }) {
  return <dl class={['grid gap-px bg-rule', props.class]}>{props.children}</dl>;
}

/** One labelled cell of a title block. */
export function Cell(props: { label: string; children: JSX.Element; trouble?: boolean; count?: boolean }) {
  return (
    <div class="bg-sheet px-3 py-1.5">
      <dt>
        <Label>{props.label}</Label>
      </dt>
      <dd
        class={[
          props.count ? 'text-lg font-bold' : 'text-[0.9375rem] font-medium',
          props.trouble ? 'text-revision' : 'text-graphite',
        ]}
      >
        {props.children}
      </dd>
    </div>
  );
}

export function SectionHead(props: { children: JSX.Element; id: string; level?: 2 | 3 }) {
  return (
    <Show
      when={props.level === 3}
      fallback={
        <h2 id={props.id} class="px-3 pb-1 pt-3">
          <Label>{props.children}</Label>
        </h2>
      }
    >
      <h3 id={props.id} class="px-3 pb-1 pt-3">
        <Label>{props.children}</Label>
      </h3>
    </Show>
  );
}

/** The ruled column header of a register list; the rows carry the meaning. */
export function ColumnHead(props: { class: string; children: JSX.Element }) {
  return (
    <div aria-hidden="true" class={['gap-3 border-y border-rule bg-titleblock px-3 py-1', props.class]}>
      {props.children}
    </div>
  );
}

/** A page's heading: an optional trail above, the title, a soft context line. */
export function PageHead(props: {
  title: JSX.Element;
  children?: JSX.Element;
  meta?: string;
  trail?: JSX.Element;
}) {
  return (
    <div class="mb-5">
      <Show when={props.trail}>
        <nav aria-label="Breadcrumb" class="mb-1.5 text-sm text-graphite-soft">
          {props.trail}
        </nav>
      </Show>
      <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 class="text-2xl font-semibold tracking-[-0.01em]">{props.title}</h1>
        <Show when={props.children}>
          <p class="flex flex-wrap items-center gap-x-1.5 text-sm text-graphite-soft">{props.children}</p>
        </Show>
        <Show when={props.meta}>
          <p class="w-full text-xs text-graphite-soft lg:hidden">{props.meta}</p>
        </Show>
      </div>
    </div>
  );
}

/** The sheet frame every register page draws on. */
export function Frame(props: { children: JSX.Element; class?: string; labelledby?: string }) {
  return (
    <section aria-labelledby={props.labelledby} class={['border-[1.5px] border-graphite bg-sheet', props.class]}>
      {props.children}
    </section>
  );
}

/** The product's name as the masthead's home link. */
export function Wordmark(props: { href: string }) {
  return (
    <a href={props.href} class="text-[1.0625rem] font-bold tracking-[-0.01em] text-graphite no-underline">
      docket-ship
    </a>
  );
}

/** The masthead: the wordmark linking home, then the app's tabs and anything after them. */
export function MastheadBar(props: { home: string; children: JSX.Element }) {
  return (
    <header class="flex flex-wrap items-center gap-x-8 gap-y-2 border-b-2 border-graphite bg-sheet px-5 py-3 md:px-8">
      <Wordmark href={props.home} />
      {props.children}
    </header>
  );
}

/** The masthead's row of tabs; it scrolls sideways on a phone. */
export function Tabs(props: { label: string; children: JSX.Element }) {
  return (
    <nav aria-label={props.label} class="-mx-1 overflow-x-auto">
      <ul class="flex gap-1 px-1">{props.children}</ul>
    </nav>
  );
}

/** One masthead tab, filled register blue when it is the current page. */
export function Tab(props: { href: string; current?: boolean; children: JSX.Element }) {
  return (
    <li>
      <a
        href={props.href}
        aria-current={props.current ? 'page' : undefined}
        class="block whitespace-nowrap rounded-[3px] px-3 py-1.5 text-sm text-graphite no-underline transition-colors duration-150 hover:bg-titleblock aria-[current=page]:bg-register aria-[current=page]:hover:bg-register aria-[current=page]:font-semibold aria-[current=page]:text-white"
      >
        {props.children}
      </a>
    </li>
  );
}

/** The classes of the one filled button, for links and buttons alike. */
export const BUTTON =
  'inline-block rounded-[3px] bg-register px-4 py-2 text-sm font-semibold text-white no-underline transition-colors duration-150 hover:bg-graphite';
