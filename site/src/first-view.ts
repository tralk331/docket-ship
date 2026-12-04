// The home page's opening motion (the hero drawing pulled out, the section
// drawers opening) plays on the first view of a visit only. Coming back to
// the home page from the docs shows it settled.
let shown = false;

/** True until the home page has been shown once in this visit. */
export const isFirstView = () => !shown;

export function markShown() {
  shown = true;
}
