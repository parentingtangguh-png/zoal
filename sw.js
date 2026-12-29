const TERBITAN = "286c0a7d2560";
const INTI = [["bingkai.html","0d17597e449fbd3129258844742db6f55fac97aae7fb01d602a9426577078373"],["gaya.css","e4456db26da58ee04a98b2cbf715df0cf25f025f51466759e0d34b8a142e2dc6"],["huruf/nunito.woff2","392ceb65b76c2fb3b67c410d5944b2c95d2feec1bebc18ca5d6c8600b66b1789"],["ikon/ikon-180.png","0b345f75dbbb2f76127ffa99ea38df676f40e0f3ffa19461cbe2813a77d7a2a2"],["ikon/ikon-192.png","c10150d180e384f5018f71ff436b1d56ff88792288dcfe5bc067b28ab9291ca3"],["ikon/ikon-512.png","dd65537e94db595e705b7b167743ff338aa86271684e75d2744beb4f826cf3ab"],["ikon/ikon.svg","3f39e578abd1889b06fd6e02a979aca8ee2dd92f2185cc864c39bcb465c9bf89"],["index.html","c5c30f57f9ee88c8f99b504341784f2f22f952d041f5d7398e5dd34fa799c56f"],["js/alat.js","c9b60e3c50e819b6f62d46d5e21f472c5d558817f5aafd8d51107d52436c77d8"],["js/bantu.js","495ee24e86ba61aab810687decbdbc3eabcd4be564675c2a0a899cd424a2391d"],["js/beranda.js","790ce79aa55f3c80c3f91a9a9d067ee456c2a6a8b7f5d93ad9dcb3fee7678166"],["js/ceklis.js","10774c8b5826f86f3dc3df462ebc27c732e849f68e9ffb1e7069376f9b9cf8d8"],["js/daftar.js","4a02201ec3687eed027221006e7980dac6d00f9724e7eedce97173569cd25c56"],["js/data.js","ec2e0536445edc750c7a1f5db80c55336f7bf7b91a7bd15ea64654eb6532f159"],["js/gambar.js","600f2970e5884bab4f39eb1c0b889362de42511dc29b6a5b2fc70c7d4071a942"],["js/hasil.js","0a53068c71d45c91ef845d59221b5c9241bf02e6739289369d44591586a0753a"],["js/jawaban.js","e7ae30092dcbf22828746ee8021923bc6e5e6964a7cfabe580fed45dd80ad929"],["js/kemajuan.js","4784cb87b3343136c31e76bce064f15d1e0ee7718d0afd11aadef45a308c2e6c"],["js/laporan.js","76fa25fb43bb2ee1f703e6a0f0efe1d1631c68fb85639c8e3067f4c0213566fe"],["js/lencana.js","d6f8f6748f3b861a5c8c63f495ca95460b4a52ee72c0516b5761f5dff5c2595a"],["js/luring.js","28605498f687b146817088adcf7076d624a9fa70cc9a97db57ebfb0de88662cd"],["js/nilai.js","b2f9c540e550854e70d7c94a6383118a525171546f1e5c2a93ed710dba517084"],["js/orangtua.js","19a2a87716acddbec5cc04c2b611c7f46d4471943933b11b2d2c943bc8b58de3"],["js/percobaan.js","a006333c8de828768a60e4919a816fff8390ed76dd766c9ebc3bf75d38ffb3ab"],["js/simpan.js","a6cfc08864ae248490677885005723182a7c84912d16a79a3b6dad1d5e71675a"],["js/soal.js","7c7d6945254029a3fc61c2ea95153676a0dc33ce06535e96495c2d4e03304189"],["js/utama.js","807bf6e9479b94ab69df0770c51a48eb002e553477d177f05bc7e3378f62f565"],["situs.webmanifest","64cd476b7d2445c35c4d585ab33a3985c0c40be165cbd85dbca0a4129d861c43"]];
const AKAR = new URL(self.registration.scope);
const NAMA_INTI = "zoal-inti-" + TERBITAN;
const NAMA_INDEKS = "zoal-indeks";
const ALAMAT_INDEKS = new URL("data/indeks.json", AKAR).href;
const ALAMAT_INDEX = new URL("index.html", AKAR).href;
const DAFTAR_INTI = new Set(INTI.map(([nama]) => new URL(nama, AKAR).href));
const VERSI = /^[0-9a-f]{12}(?![\s\S])/;
const MIME = { json: "application/json", svg: "image/svg+xml", html: "text/html" };
let antreIndeks = Promise.resolve();

function relatif(alamat) {
  const url = new URL(alamat, AKAR);
  if (url.origin !== AKAR.origin || !url.pathname.startsWith(AKAR.pathname)) return null;
  return { url, nama: url.pathname.slice(AKAR.pathname.length) };
}

function isiVersi(alamat) {
  try {
    const data = relatif(alamat);
    if (!data || data.url.hash || data.url.username || data.url.password) return null;
    const { url, nama } = data;
    const versi = url.searchParams.get("v");
    if (!VERSI.test(versi ?? "") || url.search !== "?v=" + versi) return null;
    const cocok = /^(?:data\/tp\/[^/]+\.(json)|aset\/[^/]+\.(svg|html))$/.exec(nama);
    if (!cocok || /%2f|%5c/i.test(nama)) return null;
    return { alamat: url.href, nama: "zoal-isi-" + versi, tipe: MIME[cocok[1] || cocok[2]] };
  } catch { return null; }
}

async function simpanan(nama, alamat) {
  try { return await (await caches.open(nama)).match(alamat); }
  catch { return undefined; }
}

async function simpanIsi(data, respons) {
  try {
    const tipe = respons.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (respons.status === 200 && !respons.redirected && tipe === data.tipe)
      await (await caches.open(data.nama)).put(data.alamat, respons);
  } catch {}
}

function simpanIndeks(respons) {
  const pekerjaan = async () => {
    try {
      if (respons.status !== 200) return;
      const isi = await respons.clone().json();
      if (!isi || typeof isi.versi_data !== "string" || !VERSI.test(isi.versi_data)) return;
      await (await caches.open(NAMA_INDEKS)).put(ALAMAT_INDEKS, respons);
      const pertahankan = "zoal-isi-" + isi.versi_data;
      await Promise.all((await caches.keys()).filter(n => n.startsWith("zoal-isi-") && n !== pertahankan).map(n => caches.delete(n)));
    } catch {}
  };
  antreIndeks = antreIndeks.then(pekerjaan, pekerjaan);
  return antreIndeks;
}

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
        const respons = await fetch(alamat, { cache: "reload" });
        if (respons.status !== 200 || await sha256(respons.clone()) !== hash)
          throw new Error("Berkas inti tidak cocok: " + nama);
        await cache.put(alamat, respons);
      }
    } catch (galat) {
      try { await caches.delete(NAMA_INTI); } catch {}
      throw galat;
    }
    try { await simpanIndeks(await fetch(ALAMAT_INDEKS, { cache: "reload" })); } catch {}
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(n => n.startsWith("zoal-inti-") && n !== NAMA_INTI).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

function layaniIndeks(event) {
  const jaringan = fetch(event.request, { cache: "no-cache" }).then(respons => ({
    respons, simpan: simpanIndeks(respons.clone())
  }));
  // Pengisian simpanan berlanjut meski halaman sudah mendapat salinan lama.
  event.waitUntil(jaringan.then(hasil => hasil.simpan).catch(() => {}));
  const hasilJaringan = jaringan.then(hasil => hasil.respons);
  event.respondWith((async () => {
    let pengatur;
    const waktu = new Promise(selesai => { pengatur = setTimeout(() => selesai(null), 4000); });
    try {
      const respons = await Promise.race([hasilJaringan.catch(() => null), waktu]);
      if (respons?.status === 200) return respons;
      return await simpanan(NAMA_INDEKS, ALAMAT_INDEKS) ?? respons ?? await hasilJaringan;
    } finally { clearTimeout(pengatur); }
  })());
}

function layaniIsi(event, data) {
  const hasil = (async () => {
    if (event.request.cache !== "reload") {
      const lama = await simpanan(data.nama, data.alamat);
      if (lama) return { respons: lama };
    }
    const respons = await fetch(event.request);
    return { respons, simpan: simpanIsi(data, respons.clone()) };
  })();
  event.waitUntil(hasil.then(x => x.simpan).catch(() => {}));
  event.respondWith(hasil.then(x => x.respons));
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const data = relatif(event.request.url);
  if (!data) return;
  const { nama, url } = data;
  if (nama === "" || nama === "index.html" || DAFTAR_INTI.has(url.href)) {
    const alamat = nama === "" || nama === "index.html" ? ALAMAT_INDEX : url.href;
    event.respondWith((async () => await simpanan(NAMA_INTI, alamat) ?? await fetch(event.request))());
  } else if (nama === "data/indeks.json") layaniIndeks(event);
  else {
    const isi = isiVersi(url.href);
    if (isi) layaniIsi(event, isi);
  }
});

self.addEventListener("message", event => {
  const pesan = event.data;
  if (!pesan || pesan.jenis !== "simpan" || !Array.isArray(pesan.alamat)) return;
  event.waitUntil((async () => {
    for (const alamat of pesan.alamat.slice(0, 20)) {
      if (typeof alamat !== "string") continue;
      const data = isiVersi(alamat);
      if (!data) continue;
      try {
        if (!(await simpanan(data.nama, data.alamat))) await simpanIsi(data, await fetch(data.alamat));
      } catch {}
    }
  })());
});
