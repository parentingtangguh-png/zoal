// Situs ini sudah pindah. Perangkat yang masih menyimpan versi lama diarahkan ke alamat baru.
// Kemajuan anak di localStorage tidak disentuh.
const BARU = "https://zoalzede.pages.dev/";

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(n => n.startsWith("zoal-")).map(n => caches.delete(n)));
    await self.clients.claim();
    for (const jendela of await self.clients.matchAll({ type: "window" })) jendela.navigate(jendela.url).catch(() => {});
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.mode === "navigate" && event.request.destination === "document") event.respondWith(Response.redirect(new URL(new URL(event.request.url).pathname, BARU), 302));
});
