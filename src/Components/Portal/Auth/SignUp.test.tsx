import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import SignUp from "./SignUp";
import { get } from "../../../localPortal/database";
import {
  clearPortalSessionHint,
  getPortalSessionHint,
  setPortalSessionHint,
} from "../../../utils/portalSessionHint";

vi.mock("sweetalert2", () => ({
  default: { fire: vi.fn().mockResolvedValue({}) },
  fire: vi.fn().mockResolvedValue({}),
}));
vi.mock("../../../localPortal/database", () => ({
  ref: (_database: any, path: string) => ({ path }),
  child: (_reference: any, path: string) => ({ path }),
  get: vi.fn(),
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let container: HTMLDivElement | null = null;
let root: ReturnType<typeof createRoot> | null = null;

function mountSignUp() {
  let authCallback: ((user: any) => void) | null = null;
  const unsubscribe = vi.fn();
  const signOut = vi.fn();
  const firebase = {
    auth: () => ({
      onAuthStateChanged: (callback: (user: any) => void) => {
        authCallback = callback;
        return unsubscribe;
      },
      signOut,
      signInWithPopup: vi.fn(),
    }),
  };

  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);

  act(() => {
    root!.render(
      <MemoryRouter initialEntries={["/signup"]}>
        <Routes>
          <Route path="/signup" element={<SignUp firebase={firebase} provider={{}} database={{}} />} />
          <Route path="/member" element={<div>Member portal loaded</div>} />
          <Route path="/newuser" element={<div>New user onboarding</div>} />
        </Routes>
      </MemoryRouter>
    );
  });

  return {
    container: container!,
    unsubscribe,
    triggerAuth: async (user: any) => {
      await act(async () => {
        authCallback?.(user);
        await Promise.resolve();
        await Promise.resolve();
      });
    },
  };
}

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
    root = null;
  }
  container?.remove();
  container = null;
  clearPortalSessionHint();
  vi.clearAllMocks();
});

test("renders the signup UI immediately, saves hint, and auto-redirects signed-in members via router", async () => {
  (get as any).mockResolvedValue({
    exists: () => true,
    val: () => ({ allowed: true, signed_up: true }),
  });

  const { container: el, triggerAuth, unsubscribe } = mountSignUp();
  expect(el.textContent).toContain("Sign in with Google");

  await triggerAuth({ uid: "member-1" });
  expect(get).toHaveBeenCalledTimes(1);
  expect(el.textContent).toContain("Member portal loaded");
  expect(getPortalSessionHint()).toBe("member-1");
  expect(unsubscribe).toHaveBeenCalled();
});

test("redirects straight to /member without querying the database when session hint matches uid", async () => {
  setPortalSessionHint("member-cached");
  const { container: el, triggerAuth } = mountSignUp();

  await triggerAuth({ uid: "member-cached" });
  expect(get).not.toHaveBeenCalled();
  expect(el.textContent).toContain("Member portal loaded");
});

test("keeps the signup UI and clears any stale session hint when signed out", async () => {
  setPortalSessionHint("stale-uid");
  const { container: el, triggerAuth } = mountSignUp();

  await triggerAuth(null);
  expect(el.textContent).toContain("Sign in with Google");
  expect(getPortalSessionHint()).toBeNull();
});

test("stays on signup UI if the profile check fails or user is not signed up", async () => {
  (get as any).mockRejectedValueOnce(new Error("network error"));
  const first = mountSignUp();
  await first.triggerAuth({ uid: "member-2" });
  expect(first.container.textContent).toContain("Sign in with Google");

  act(() => root!.unmount());
  root = null;
  first.container.remove();

  (get as any).mockResolvedValueOnce({
    exists: () => true,
    val: () => ({ allowed: true, signed_up: false }),
  });
  const second = mountSignUp();
  await second.triggerAuth({ uid: "member-3" });
  expect(second.container.textContent).toContain("Sign in with Google");
});
