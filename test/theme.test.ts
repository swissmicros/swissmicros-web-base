// @vitest-environment happy-dom
// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// Ported from the swissmicros-calc-web shell (test/theme.test.ts).
//
// The light / dark switch (src/theme.ts), on a neutral storage key: an app keeps its own.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { kept as keptAt, mountThemeSwitch as mountAt, onThemeChange, themeBootScript } from "../src/theme.js";

const KEY = "app-theme";
const kept = () => keptAt(KEY);
const mountThemeSwitch = (host: HTMLElement) => mountAt(host, KEY);

let host: HTMLElement;
beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.body.innerHTML = '<div id="theme-host"></div>';
  host = document.getElementById("theme-host")!;
});
const listening: [string, () => void][] = [];
/** A window listener the test removes again in afterEach. */
function listen(type: string, fn: () => void) {
  window.addEventListener(type, fn);
  listening.push([type, fn]);
}
afterEach(() => {
  vi.restoreAllMocks();
  for (const [type, fn] of listening.splice(0)) window.removeEventListener(type, fn);
});

/** The system's colour scheme, as matchMedia reports it; set() changes it and tells the listeners. */
function systemScheme(dark: boolean) {
  const listeners = new Set<() => void>();
  const mql = {
    get matches() {
      return dark;
    },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  };
  vi.spyOn(window, "matchMedia").mockImplementation(() => mql as unknown as MediaQueryList);
  return {
    set(d: boolean) {
      dark = d;
      for (const fn of listeners) fn();
    },
  };
}

const button = (theme: string) => host.querySelector<HTMLButtonElement>(`button[data-theme="${theme}"]`)!;
const pressed = () => [...host.querySelectorAll("button")].filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.theme);

describe("theme switch", () => {
  it("a mouse click on a theme button gives the focus back to the page; Enter on it keeps it there", () => {
    mountThemeSwitch(host);
    const dark = button("dark");
    dark.focus();
    dark.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(document.activeElement).toBe(document.body);
    const light = button("light");
    light.focus();
    light.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.activeElement).toBe(light);
  });

  it("two buttons; with nothing stored, the system's theme pressed, nothing forced or stored", () => {
    systemScheme(true);
    mountThemeSwitch(host);
    expect([...host.querySelectorAll("button")].map((b) => b.dataset.theme)).toEqual(["light", "dark"]);
    expect(pressed()).toEqual(["dark"]);
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    expect(kept()).toBe("system");
    expect(host.querySelector(".theme-switch")!.getAttribute("role")).toBe("group");
  });

  it("until one is picked it follows the system as it changes; once picked, the pick is kept", () => {
    const os = systemScheme(false);
    mountThemeSwitch(host);
    expect(pressed()).toEqual(["light"]);
    os.set(true);
    expect(pressed()).toEqual(["dark"]);
    button("light").click();
    expect(localStorage.getItem(KEY)).toBe("light");
    os.set(false);
    os.set(true);
    expect(pressed()).toEqual(["light"]);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("dark sets data-theme and stores app-theme=dark", () => {
    mountThemeSwitch(host);
    button("dark").click();
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem("app-theme")).toBe("dark");
    expect(pressed()).toEqual(["dark"]);
    expect(kept()).toBe("dark");
  });

  it("a stored pick the boot script did not apply is applied and pressed, whatever the system's", () => {
    systemScheme(false);
    localStorage.setItem("app-theme", "dark");
    mountThemeSwitch(host);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(pressed()).toEqual(["dark"]);
  });

  it("a stored pick (the boot script has applied it) is pressed, whatever the system's", () => {
    systemScheme(true);
    localStorage.setItem("app-theme", "light");
    document.documentElement.setAttribute("data-theme", "light");
    mountThemeSwitch(host);
    expect(pressed()).toEqual(["light"]);
  });

  it("storage throwing still switches the theme", () => {
    const boom = () => {
      throw new Error("blocked");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(boom);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(boom);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(boom);
    systemScheme(false);
    mountThemeSwitch(host);
    expect(pressed()).toEqual(["light"]);
    button("dark").click();
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(pressed()).toEqual(["dark"]);
  });

  it("fires the web-theme event on a change", () => {
    mountThemeSwitch(host);
    const seen: string[] = [];
    listen("web-theme", () => seen.push(document.documentElement.getAttribute("data-theme") ?? "system"));
    button("dark").click();
    button("light").click();
    expect(seen).toEqual(["dark", "light"]);
  });

  it("fires the old shell-theme event too, for listeners that predate the base", () => {
    const heard: string[] = [];
    listen("shell-theme", () => heard.push("old"));
    listen("web-theme", () => heard.push("new"));
    mountThemeSwitch(host).querySelector<HTMLButtonElement>('[data-theme="dark"]')!.click();
    expect(heard).toEqual(["new", "old"]);
  });

  it("onThemeChange runs once per switch", () => {
    mountThemeSwitch(host);
    const fn = vi.fn();
    const off = onThemeChange(fn);
    button("dark").click();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith("dark");
    off();
    button("light").click();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("the boot script reads the same key the switch writes", () => {
    expect(themeBootScript(KEY)).toContain('localStorage.getItem("app-theme")');
    localStorage.setItem(KEY, "dark");
    document.documentElement.removeAttribute("data-theme");
    new Function(themeBootScript(KEY).replace(/^<script>|<\/script>$/g, ""))();
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});
