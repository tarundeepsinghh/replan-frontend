"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import { setUnauthorizedHandler } from "@/lib/api/client";
import { authApi, usersApi } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type { User } from "@/lib/api/types";
import { tokenStore } from "./token-store";

interface AuthContextValue {
  // null = logged out; undefined = not known yet (first render, before the
  // browser's storage has been read).
  token: string | null | undefined;
  user: User | undefined;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { name: string; email: string; password: string }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// localStorage as a React-readable store. On the server there is no storage,
// so the snapshot is `undefined` ("don't know yet") rather than "logged out",
// which prevents a flash of the login page before the token is read.
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab logging in or out changes storage; follow it here too.
  const onStorage = (e: StorageEvent) => e.key === "replan_token" && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useSyncExternalStore(subscribe, tokenStore.get, () => undefined);

  const { data: user } = useQuery({
    queryKey: queryKeys.me,
    queryFn: ({ signal }) => usersApi.me(signal),
    enabled: Boolean(token),
    staleTime: 5 * 60_000,
  });

  const signIn = useCallback(
    (result: { accessToken: string; user: User }) => {
      queryClient.clear(); // nothing from a previous account may linger
      tokenStore.set(result.accessToken);
      queryClient.setQueryData(queryKeys.me, result.user);
      notify();
    },
    [queryClient],
  );

  const logout = useCallback(() => {
    tokenStore.clear();
    queryClient.clear();
    notify();
    router.replace("/login");
  }, [queryClient, router]);

  // Any API call answered with 401 (expired or revoked token) ends the
  // session and sends the user to log in, remembering where they were.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      tokenStore.clear();
      queryClient.clear();
      notify();
      const next = encodeURIComponent(window.location.pathname);
      router.replace(`/login?next=${next}`);
    });
    return () => setUnauthorizedHandler(null);
  }, [queryClient, router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user: token ? user : undefined,
      login: async (email, password) => signIn(await authApi.login({ email, password })),
      register: async (input) =>
        signIn(
          await authApi.register({
            ...input,
            // The browser knows the user's timezone; "today" is computed in it.
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        ),
      logout,
    }),
    [token, user, signIn, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
