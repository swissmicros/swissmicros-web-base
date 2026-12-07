// @vitest-environment happy-dom
// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// The focus helper (src/focus.ts): a mouse click lets go of the control, Enter or Space keeps it.
import { describe, expect, it } from 'vitest';
import { byMouse, letGoAfterMouseClick } from '../src/focus.js';

const click = (el: HTMLElement, detail: number) => el.dispatchEvent(new MouseEvent('click', { detail, bubbles: true }));

describe('byMouse', () => {
  it('a click with a count is the mouse, one without is the keyboard', () => {
    expect(byMouse(new MouseEvent('click', { detail: 1 }))).toBe(true);
    expect(byMouse(new MouseEvent('click', { detail: 0 }))).toBe(false);
  });
});

describe('letGoAfterMouseClick', () => {
  it('blurs after a mouse click, keeps the focus after Enter or Space', () => {
    document.body.innerHTML = '<button>x</button>';
    const b = document.querySelector('button')!;
    letGoAfterMouseClick(b);
    b.focus();
    click(b, 0);
    expect(document.activeElement).toBe(b);
    click(b, 1);
    expect(document.activeElement).not.toBe(b);
  });
});
