"use client";

import { useEffect } from "react";
import { syncPushSubscription } from "@/lib/push";

// If this browser already allows notifications, make sure its subscription
// belongs to whoever is signed in now (a shared computer, a new login).
export function PushSync() {
  useEffect(() => {
    void syncPushSubscription().catch(() => undefined);
  }, []);
  return null;
}
