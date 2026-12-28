const TERBITAN = "730cc42ca12b";
const INTI = [["bingkai.html","0d17597e449fbd3129258844742db6f55fac97aae7fb01d602a9426577078373"],["gaya.css","5d3087be38d77f134efb6bf7eda21a1732d12493e519498c91ae3c2ef5e8eae9"],["ikon/ikon-180.png","0b345f75dbbb2f76127ffa99ea38df676f40e0f3ffa19461cbe2813a77d7a2a2"],["ikon/ikon-192.png","c10150d180e384f5018f71ff436b1d56ff88792288dcfe5bc067b28ab9291ca3"],["ikon/ikon-512.png","dd65537e94db595e705b7b167743ff338aa86271684e75d2744beb4f826cf3ab"],["ikon/ikon.svg","3f39e578abd1889b06fd6e02a979aca8ee2dd92f2185cc864c39bcb465c9bf89"],["index.html","1f1b081a6a06ed8a076cf3d8ec98c8c824aac4f3de86e8cfc7a2faa8b494539d"],["js/alat.js","814d14645a82ed8438012e41afd259a0b32225e0b28774f9a430538db4138a22"],["js/bantu.js","5e35f2cefe5ea4e512ce7fcfa955bbca4c8c9e0c4ea06e73ae8621f2d24448b5"],["js/beranda.js","945569e91243240abfcc721e59800467d62f936578d30133df44c96ea1b1f65a"],["js/ceklis.js","10774c8b5826f86f3dc3df462ebc27c732e849f68e9ffb1e7069376f9b9cf8d8"],["js/daftar.js","154bc0e595e7ad40bd62677edaae6295f0732794a9393b368d7c5dcb484d91c6"],["js/data.js","f9979837d2e8e1b22ec3eb730e9e36ab986457de7b5972d1711e4c916776c37b"],["js/gambar.js","600f2970e5884bab4f39eb1c0b889362de42511dc29b6a5b2fc70c7d4071a942"],["js/hasil.js","b1c638bd0118ba9eb51ebc15890e0ce2f7a70ed288623c12ba0d85f5fc33b7e6"],["js/jawaban.js","399b04652fa39a67e3052133578077615fcd0f62e4ffb15ee5aa5bf8d61b7072"],["js/laporan.js","c2005cdd08114dbd6a0ceda7d0fe8c01f9b5ffdc126f8873e72204173790437d"],["js/luring.js","28605498f687b146817088adcf7076d624a9fa70cc9a97db57ebfb0de88662cd"],["js/nilai.js","88b021a0c05884b4331699c08cf00f23cfa7c52a2f5f2ff12f02c543b154eaef"],["js/orangtua.js","b0db328a50fd0b5f00411a172774c709d5c3e4ba6a0260c5facbc6e51dba0773"],["js/percobaan.js","fe7ca9cb59bf74eb2859a702071ba14693b609bea3b77af678a20463e61beaf4"],["js/simpan.js","a6cfc08864ae248490677885005723182a7c84912d16a79a3b6dad1d5e71675a"],["js/soal.js","0df24313e4ed8d3634240955b02d6c0c9a7a08fa29f8977ab80bd2d911a69946"],["js/utama.js","b7ce6d0517f2523f226f060989a930de09cf56c1ecbe1a6167f1bc0415762961"],["situs.webmanifest","9de6831fbd2b26e9d00edf124f3d456a9b0c7c3dc752f2a6e8a83f06576da587"]];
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
