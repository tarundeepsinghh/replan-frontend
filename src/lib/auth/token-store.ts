// Where the login token lives in the browser. localStorage survives reloads
// and is per-origin. Every access is wrapped because localStorage throws in
// some private-browsing modes and doesn't exist during server rendering.
const TOKEN_KEY = "replan_token";

export const tokenStore = {
  get(): string | null {
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  set(token: string): void {
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
      // Storage unavailable: the session lasts until the tab closes.
    }
  },

  clear(): void {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Nothing stored, nothing to clear.
    }
  },
};
