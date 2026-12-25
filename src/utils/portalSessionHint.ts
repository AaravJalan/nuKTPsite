const PORTAL_SESSION_KEY = "ktp_portal_signed_in_uid";

/** Reads the cached signed-in member UID used only as a client routing hint. */
export function getPortalSessionHint(): string | null {
  try {
    const value = window.localStorage.getItem(PORTAL_SESSION_KEY);
    return value && value.trim() ? value : null;
  } catch {
    return null;
  }
}

/** Records that this browser completed member portal authentication for `uid`. */
export function setPortalSessionHint(uid: string): void {
  if (!uid) return;
  try {
    window.localStorage.setItem(PORTAL_SESSION_KEY, uid);
  } catch {
    // Ignore storage restrictions in private browsing.
  }
}

/** Clears the cached signed-in hint on sign-out or failed verification. */
export function clearPortalSessionHint(): void {
  try {
    window.localStorage.removeItem(PORTAL_SESSION_KEY);
  } catch {
    // Ignore storage restrictions in private browsing.
  }
}
