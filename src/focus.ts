// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// Ported from dm42 web/src/mouse-focus.ts (e7ac3bb), via swissmicros-calc-web.
//
// The page's keys may belong to the app, but a focused button or link takes Enter and Space for itself. So
// after a mouse or touch click on a bar, tab or panel control (a click with a count: event.detail > 0) the focus goes
// back to the page, and the next ENTER reaches the app instead of pressing the control again. Enter or Space
// on the control (a click with no count) keeps the focus where it is, for keyboard users.

/** True for a mouse or touch click (one with a count), false for Enter or Space. */
export const byMouse = (e: Event): boolean => ((e as MouseEvent).detail ?? 0) > 0;

/** After each mouse or touch click on el, takes the focus off it (to the page). */
export function letGoAfterMouseClick(el: HTMLElement): void {
  el.addEventListener('click', (e) => {
    if (byMouse(e)) el.blur();
  });
}
