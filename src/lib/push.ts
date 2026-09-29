import { notificationsApi } from "@/lib/api/endpoints";

// Browser push, from the page's side:
//  1. ask the user for permission (only ever in response to a click);
//  2. register the service worker (public/sw.js), which shows notifications;
//  3. subscribe with the server's public VAPID key, which gives an endpoint
//     at the browser vendor's push service plus encryption keys;
//  4. send that subscription to our API, which pushes to it.

export type PushState =
  | "unsupported" // this browser can't do Web Push
  | "unavailable" // the server has push switched off
  | "denied" // the user blocked notifications for this site
  | "off"
  | "on";

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export async function pushState(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  const registration = await navigator.serviceWorker.getRegistration("/sw.js");
  const subscription = await registration?.pushManager.getSubscription();
  return subscription && Notification.permission === "granted" ? "on" : "off";
}

export async function enablePush(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  const config = await notificationsApi.pushConfig();
  if (!config.enabled || !config.publicKey) return "unavailable";

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";

  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      // Browsers require every push to show a visible notification.
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(config.publicKey),
    }));
  await register(subscription);
  return "on";
}

export async function disablePush(): Promise<PushState> {
  const registration = await navigator.serviceWorker.getRegistration("/sw.js");
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) {
    await notificationsApi.unsubscribe(subscription.endpoint).catch(() => undefined);
    await subscription.unsubscribe();
  }
  return "off";
}

// On a shared computer, the browser's subscription should follow whoever is
// signed in. Called on app load; a no-op unless push is already granted.
export async function syncPushSubscription(): Promise<void> {
  if (!pushSupported() || Notification.permission !== "granted") return;
  const registration = await navigator.serviceWorker.getRegistration("/sw.js");
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) await register(subscription);
}

function register(subscription: PushSubscription) {
  const json = subscription.toJSON();
  // Only the fields the API accepts (it rejects unknown ones).
  return notificationsApi.subscribe({
    endpoint: json.endpoint!,
    keys: { p256dh: json.keys!.p256dh, auth: json.keys!.auth },
    userAgent: navigator.userAgent.slice(0, 300),
  });
}

// VAPID keys are base64url text; the browser wants raw bytes.
function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const base64 = (value + "=".repeat((4 - (value.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
