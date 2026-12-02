// A revision delta: the numbered triangle a drafter writes beside a change.
export default function Delta(props: { n: number }) {
  return (
    <svg
      class="inline-block size-[1.15rem] shrink-0 text-revision"
      viewBox="0 0 20 18"
      aria-hidden="true"
    >
      <path d="M10 1.2 L19.2 16.8 H0.8 Z" fill="currentColor" />
      <text
        x="10"
        y="14.6"
        text-anchor="middle"
        fill="#fff"
        font-family="'Archivo Variable', sans-serif"
        font-weight="700"
        font-size={props.n > 9 ? '6.5' : '8.5'}
      >
        {props.n}
      </text>
    </svg>
  );
}
