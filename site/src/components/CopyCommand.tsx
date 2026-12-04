import { createSignal } from 'solid-js';

/**
 * A command on the film ground with a Copy button. The command is plain text
 * in the HTML, so it can be selected without scripts too.
 */
export default function CopyCommand(props: { command: string; label: string }) {
  const [copied, setCopied] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(props.command);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer);
    timer = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div class="flex items-stretch border border-titleblock bg-film">
      <pre tabindex="0" class="min-w-0 flex-1 overflow-x-auto px-4 py-3 font-mono text-[0.8125rem] leading-relaxed">
        <code>{props.command}</code>
      </pre>
      <button
        type="button"
        onClick={copy}
        aria-label={props.label}
        class="shrink-0 border-l border-titleblock px-4 text-sm font-medium text-register transition-colors duration-150 hover:bg-titleblock"
      >
        <span aria-live="polite">{copied() ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  );
}
