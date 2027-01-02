const TERBITAN = "85873b295e01";
const INTI = [["bingkai.html","b655155a828f1b0ac632de61174600e425b1bd853d4b355462dc9fc890da001e"],["gaya.css","018b02f2e7d7b7de82ac00023a65f0d8c4a91f5fdab9af01d67a570303b13666"],["huruf/arab.woff2","bc4c9ca9d8b7a56472bfcf2e32bb0ef84b9e67963d7680e36f8b3b876bd86de7"],["huruf/nunito-tambahan.woff2","7f4d2d5789f1be17baa71522d1e365211c865ef5f79d3847cc94f08cd571dc62"],["huruf/nunito.woff2","392ceb65b76c2fb3b67c410d5944b2c95d2feec1bebc18ca5d6c8600b66b1789"],["huruf/oxanium.woff2","03b626008e6378e79e8e549bf99062ed1847e79e32b6065110310750043e062b"],["ikon/bintang.svg","da359ed73ec7bc092bea7d37d7c40a2768c38c445b2a8c741889542140b999e7"],["ikon/bulan.svg","574e86db254b3a3398fc9dfb0ea17840cfbb3e12ecfd1477ad88511439549032"],["ikon/cakrawala.svg","3d312f6c260b7faebdf44948fa4dc6571d5db3bdcf1c0211f4396a5a7e762ad5"],["ikon/ikon-180.png","0b345f75dbbb2f76127ffa99ea38df676f40e0f3ffa19461cbe2813a77d7a2a2"],["ikon/ikon-192.png","c10150d180e384f5018f71ff436b1d56ff88792288dcfe5bc067b28ab9291ca3"],["ikon/ikon-512.png","dd65537e94db595e705b7b167743ff338aa86271684e75d2744beb4f826cf3ab"],["ikon/ikon.svg","3f39e578abd1889b06fd6e02a979aca8ee2dd92f2185cc864c39bcb465c9bf89"],["ikon/planet-cincin.svg","28e46e30c0bea006e726572a6c1fc46b54131525b069785230a4493ee00ad7da"],["ikon/planet-merah.svg","4e992f7855ef560d352972ea69f4c6e0bc4607a4da1da4999e0b53bc96d9a4db"],["index.html","cd3132700874e223bc85bacdf1d78c181ff1cc8aff367235eae1a21b47d6336f"],["js/alat.js","c9b60e3c50e819b6f62d46d5e21f472c5d558817f5aafd8d51107d52436c77d8"],["js/bantu.js","c7585944730f76689161f91c66355e9edcb11a96e120e9859a3de75bef275135"],["js/beranda.js","7cd1eb3cc1de2c6c60ec1d89e481530231acab437dc6703dcb9da27c29dc1323"],["js/ceklis.js","7a2329f4477f7f7d166974f8dfb560c71ad7c0fd91a2fa619209a20ee7b893d6"],["js/daftar.js","add716cd1cedf2465290f7281f17a53f90f74540b3827d1ef0407fd9c87a1abe"],["js/data.js","ff739912666c9f0b4b998af406fc46eb225b9cf09e33602872e0116a26f9b7a0"],["js/gambar.js","600f2970e5884bab4f39eb1c0b889362de42511dc29b6a5b2fc70c7d4071a942"],["js/hasil.js","47db5b106039c2fa7b0ef9de68c9ef76d5afc65aa5261c3d7cfb355718d11c9d"],["js/jawaban.js","daab8a7dc9f4bcaae1ead18678c83c124c64c160b6ec5df4ce309c05cdde013a"],["js/kemajuan.js","e838f6232874446210363ec7c49ba36881bac0b100b39c7a5bbfab2c83f1aa01"],["js/ketikan.js","082eaf50b924d9d84d8cb2fb81f95341e0a014aad488c390d474eced1057247c"],["js/laporan.js","75e8fbee1659b11c23e6bfbd46340559a6434cea0bfa683bf0c9146ef8579907"],["js/lencana.js","3398dbf24aabd20a60dd3a990e83c054dd2015461ecc83768e2001b99efc3b13"],["js/luring.js","28605498f687b146817088adcf7076d624a9fa70cc9a97db57ebfb0de88662cd"],["js/mapel.js","920102373783f970e381a0f827be72191f07f2c27a954222f3aaa9a7d3acb822"],["js/nilai.js","fdb6f3a09a8835598eedb2a58bdc344d3467d1898cde39cdd087474974ebd4fc"],["js/orangtua.js","2a3f2a6ad0b5d1d192bf634ca315b2f511d6fa2261b60bf7b04450518e7b7717"],["js/pengaturan-mapel.js","aaa82483e09fa61d82cc7a06d5b74f658f7756139794ac18e53f5bdaa99a9e2d"],["js/percobaan.js","363a9d41ae656c358d22c239b6f7af54b0934dd470f1417f8d560181acb55332"],["js/simpan.js","872477702898a4e1ae11450f94c6b439ec9a2d19daaad0b29ddc864b845edc65"],["js/soal.js","84b4b21ef43d2b13dd9ce2df7450ae57160534e7ad52ffc7598e8038d9e9ae68"],["js/suara.js","c7af7a3785ea488b79c669a6d22580b261953078279683f41952a8491d8cd6e6"],["js/utama.js","69ea488845f4c3b9e96199cb8a4cd76b3f838c250ae2576f6f4a4c60876d20cf"],["situs.webmanifest","23f7e221180e31bc303b3b38143f49d624c8ada2b55c85cb653e141349916bec"]];
const AKAR = new URL(self.registration.scope);
const NAMA_INTI = "zoal-inti-" + TERBITAN;
const NAMA_INDEKS = "zoal-indeks";
const ALAMAT_INDEX = new URL("index.html", AKAR).href;
const DAFTAR_INTI = new Set(INTI.map(([nama]) => new URL(nama, AKAR).href));
const VERSI = /^[0-9a-f]{12}(?![\s\S])/;
const MIME = { json: "application/json", jpg: "image/jpeg", svg: "image/svg+xml", html: "text/html", mp3: "audio/mpeg" };
// GitHub Pages mengirim MP3 sebagai audio/mp3.
const SAMA = { "audio/mp3": "audio/mpeg" };
// Satu isian untuk setiap mata pelajaran, sama dengan js/pengaturan-mapel.js. Baris ini berupa JSON dan diperiksa saat terbitan dibuat.
const MAPEL = [{"kode":"MTK","folder":"","gambar":"svg"},{"kode":"BIN","folder":"BIN/","gambar":"jpg|svg"},{"kode":"PAI","folder":"PAI/","gambar":"jpg|svg"},{"kode":"IAS","folder":"IAS/","gambar":"jpg|svg"},{"kode":"ING","folder":"ING/","gambar":"jpg|svg|mp3"},{"kode":"PPA","folder":"PPA/","gambar":"jpg|svg"}];
// Setiap mata pelajaran punya indeks, awalan simpanan isi, dan antrean sendiri, jadi tidak saling menghapus atau menunggu.
const SEMUA_MAPEL = MAPEL.map(({ kode, folder, gambar }) => {
  const awalan = "zoal-isi-" + (folder && kode + "-");
  return {
    indeks: new URL("data/" + folder + "indeks.json", AKAR).href, namaIndeks: "data/" + folder + "indeks.json", awalan,
    isi: new RegExp("^(?:data/" + folder + "tp/[^/]+\\.(json)|aset/" + folder + "[^/]+\\.(" + gambar + "|html))$"),
    // Indeks di folder utama terbit sebelum ada pilihan mata pelajaran, jadi tidak memuat kodenya.
    sah: indeks => folder === "" || indeks.mapel === kode,
    milik: nama => nama.startsWith(awalan) && VERSI.test(nama.slice(awalan.length)), antre: Promise.resolve()
  };
});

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
    if (/%2f|%5c/i.test(nama)) return null;
    for (const mapel of SEMUA_MAPEL) {
      const cocok = mapel.isi.exec(nama);
      if (cocok) return { mapel, alamat: url.href, nama: mapel.awalan + versi, tipe: MIME[cocok[1] || cocok[2]] };
    }
    return null;
  } catch { return null; }
}

async function simpanan(nama, alamat) {
  try { return await (await caches.open(nama)).match(alamat); }
  catch { return undefined; }
}

async function simpanIsi(data, respons) {
  try {
    const tipe = respons.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (respons.status === 200 && !respons.redirected && (SAMA[tipe] ?? tipe) === data.tipe)
      await (await caches.open(data.nama)).put(data.alamat, respons);
  } catch {}
}

function simpanIndeks(mapel, respons) {
  const pekerjaan = async () => {
    try {
      if (respons.status !== 200) return;
      const isi = await respons.clone().json();
      if (!isi || typeof isi.versi_data !== "string" || !VERSI.test(isi.versi_data) || !mapel.sah(isi)) return;
      await (await caches.open(NAMA_INDEKS)).put(mapel.indeks, respons);
      const pertahankan = mapel.awalan + isi.versi_data;
      await Promise.all((await caches.keys()).filter(n => mapel.milik(n) && n !== pertahankan).map(n => caches.delete(n)));
    } catch {}
  };
  mapel.antre = mapel.antre.then(pekerjaan, pekerjaan);
  return mapel.antre;
}

// Pada kunjungan pertama hanya indeks mata pelajaran utama yang pasti tersimpan; yang lain dilengkapi saat isinya dipakai.
async function lengkapiIndeks(mapel) {
  try {
    if (!(await simpanan(NAMA_INDEKS, mapel.indeks)))
      await simpanIndeks(mapel, await fetch(mapel.indeks, { cache: "no-cache" }));
  } catch {}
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
    try { await simpanIndeks(SEMUA_MAPEL[0], await fetch(SEMUA_MAPEL[0].indeks, { cache: "reload" })); } catch {}
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(n => n.startsWith("zoal-inti-") && n !== NAMA_INTI).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

function layaniIndeks(event, mapel) {
  const jaringan = fetch(event.request, { cache: "no-cache" }).then(respons => ({
    respons, simpan: simpanIndeks(mapel, respons.clone())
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
      return await simpanan(NAMA_INDEKS, mapel.indeks) ?? respons ?? await hasilJaringan;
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
    return;
  }
  const mapel = SEMUA_MAPEL.find(m => m.namaIndeks === nama);
  if (mapel) layaniIndeks(event, mapel);
  else {
    const isi = isiVersi(url.href);
    if (isi) layaniIsi(event, isi);
  }
});

self.addEventListener("message", event => {
  const pesan = event.data;
  if (!pesan || pesan.jenis !== "simpan" || !Array.isArray(pesan.alamat)) return;
  event.waitUntil((async () => {
    const isi = pesan.alamat.slice(0, 20).map(alamat => typeof alamat === "string" ? isiVersi(alamat) : null).filter(Boolean);
    // Berjalan bersamaan, supaya indeks yang lambat atau gagal tidak menahan penyimpanan isi.
    const indeks = Promise.all([...new Set(isi.map(data => data.mapel))].map(lengkapiIndeks));
    for (const data of isi) {
      try {
        if (!(await simpanan(data.nama, data.alamat))) await simpanIsi(data, await fetch(data.alamat));
      } catch {}
    }
    await indeks;
  })());
});
