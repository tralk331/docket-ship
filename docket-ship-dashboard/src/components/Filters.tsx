// The filter bar of the Tickets and Decisions views. Each filter lives in
// the URL, so a filtered view can be shared; a change applies at once.
import { useSearchParams } from '@solidjs/router';
import { For, Show } from 'solid-js';
import { Label } from '@docket-ship/ui';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterDef {
  name: string;
  label: string;
  options: FilterOption[];
  /** The "any" option's text. */
  any?: string;
}

/** The current value of each named search param, empty ones dropped. */
export function useFilters<K extends string>(names: readonly K[]) {
  const [params, setParams] = useSearchParams();
  const values = () => {
    const out: Partial<Record<K, string>> = {};
    for (const name of names) {
      const v = params[name];
      if (typeof v === 'string' && v) out[name] = v;
    }
    return out;
  };
  const set = (name: string, value: string) => setParams({ [name]: value || undefined }, { scroll: false });
  return { values, set };
}

export default function Filters(props: {
  action: string;
  filters: FilterDef[];
  values: Record<string, string | undefined>;
  onChange: (name: string, value: string) => void;
}) {
  const active = () => props.filters.filter((f) => props.values[f.name]).length;
  return (
    <form
      method="get"
      action={props.action}
      role="search"
      aria-label="Filters"
      class="flex flex-wrap items-end gap-x-3 gap-y-2 border-b-[1.5px] border-graphite px-3 py-2.5"
      onSubmit={(e) => e.preventDefault()}
    >
      <For each={props.filters}>
        {(f) => {
          // A value from a shared link that no doc has any more still shows.
          const options = () => {
            const v = props.values[f.name];
            return v && !f.options.some((o) => o.value === v) ? [...f.options, { value: v, label: v }] : f.options;
          };
          return (
            <label class="flex min-w-0 flex-col gap-0.5">
              <Label>{f.label}</Label>
              <select
                name={f.name}
                class={[
                  'h-8 max-w-48 min-w-28 rounded-none border bg-sheet px-1.5 text-sm text-graphite',
                  props.values[f.name] ? 'border-register font-medium' : 'border-rule',
                ]}
                onChange={(e) => props.onChange(f.name, e.currentTarget.value)}
              >
                <option value="" selected={!props.values[f.name]}>
                  {f.any ?? 'Any'}
                </option>
                <For each={options()}>
                  {(o) => (
                    <option value={o.value} selected={props.values[f.name] === o.value}>
                      {o.label}
                    </option>
                  )}
                </For>
              </select>
            </label>
          );
        }}
      </For>
      <Show when={active()}>
        <a href={props.action} class="pb-1.5 text-sm text-register underline">
          Clear {active() === 1 ? 'filter' : 'filters'}
        </a>
      </Show>
    </form>
  );
}
