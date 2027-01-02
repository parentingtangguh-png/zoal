const TERBITAN = "@@TERBITAN@@";
const INTI = "@@INTI@@";
// Hanya kerangka situs. Soal, gambar, alat, dan audio disimpan oleh js/akses.js setelah masa aksesnya diperiksa.
const AKAR = new URL(self.registration.scope);
const NAMA_INTI = "zoal-inti-" + TERBITAN;
const ALAMAT_INDEX = new URL("index.html", AKAR).href;
const DAFTAR_INTI = new Set(INTI.map(([nama]) => new URL(nama, AKAR).href));

async function sha256(respons) {
  const hash = await crypto.subtle.digest("SHA-256", await respons.arrayBuffer());
  return Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, "0")).join("");
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(NAMA_INTI);
      for (const [nama, hash] of INTI) {
        const alamat = new URL(nama, AKAR).href;
        // Cloudflare Pages mengalihkan index.html dan bingkai.html ke alamat tanpa akhiran, jadi isinya disalin ke respons baru.
        const asal = await fetch(alamat, { cache: "reload" });
        const respons = new Response(await asal.blob(), { status: asal.status, headers: { "Content-Type": asal.headers.get("Content-Type") } });
        if (respons.status !== 200 || await sha256(respons.clone()) !== hash) throw new Error("Berkas inti tidak cocok: " + nama);
        await cache.put(alamat, respons);
      }
    } catch (galat) {
      try { await caches.delete(NAMA_INTI); } catch {}
      throw galat;
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(n => n.startsWith("zoal-inti-") && n !== NAMA_INTI).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = url.hash = "";
  const alamat = url.href === AKAR.href ? ALAMAT_INDEX : url.href;
  if (!DAFTAR_INTI.has(alamat)) return;
  event.respondWith((async () => {
    try {
      const lama = await (await caches.open(NAMA_INTI)).match(alamat);
      if (lama) return lama;
    } catch {}
    return fetch(event.request);
  })());
});
