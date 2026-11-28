// Replan's service worker. Its only job: show push notifications sent by the
// server (even when no Replan tab is open), and open the right page when one
// is clicked.

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Replan", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Replan", {
      body: data.body || "",
      icon: "/logo.svg",
      // Same tag = replaces an earlier notification instead of stacking.
      tag: data.tag,
      data: { url: data.url || "/goals" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Only ever open a page on this site, whatever the payload says.
  const target = new URL(event.notification.data?.url || "/goals", self.location.origin);
  const url = target.origin === self.location.origin ? target.href : new URL("/goals", self.location.origin).href;
  event.waitUntil(
    (async () => {
      // Reuse an open Replan tab if there is one; otherwise open a new one.
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          await client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});
