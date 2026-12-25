import React, { act } from "react";
import { createRoot } from "react-dom/client";
import Hero from "./Hero";
import {
  clearPortalSessionHint,
  setPortalSessionHint,
} from "../../utils/portalSessionHint";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

class MockResizeObserver {
  observe() {}
  disconnect() {}
}

let container: HTMLDivElement | null = null;
let root: ReturnType<typeof createRoot> | null = null;

beforeEach(() => {
  clearPortalSessionHint();
  (globalThis as any).ResizeObserver = MockResizeObserver;
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockReturnValue({ matches: false }),
  });
});

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
    root = null;
  }
  container?.remove();
  container = null;
  clearPortalSessionHint();
});

function renderHero(maintenance = false) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(<Hero maintenance={maintenance} />);
  });
  return container.querySelector<HTMLAnchorElement>("a.studio-portal")!;
}

test("Member Portal button points to /signup when signed out", () => {
  const link = renderHero(false);
  expect(link.getAttribute("href")).toBe("/signup");
});

test("Member Portal button points to /member when a signed-in hint exists", () => {
  setPortalSessionHint("member-1");
  const link = renderHero(false);
  expect(link.getAttribute("href")).toBe("/member");
});

test("Member Portal button updates across storage events and respects maintenance", () => {
  const link = renderHero(false);
  expect(link.getAttribute("href")).toBe("/signup");

  act(() => {
    setPortalSessionHint("member-2");
    window.dispatchEvent(new Event("storage"));
  });
  expect(link.getAttribute("href")).toBe("/member");

  act(() => {
    root!.render(<Hero maintenance />);
  });
  expect(link.getAttribute("href")).toBe("/maintenance");
});
