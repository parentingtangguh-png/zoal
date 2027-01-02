// Merakit situs berlangganan tanpa bank soal. Pemakaian: node langganan/rakit.mjs FOLDER_KELUARAN [--simulator]
// Cloudflare Pages: perintah build "node langganan/rakit.mjs keluar", folder keluaran "keluar".
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const akar = join(dirname(fileURLToPath(import.meta.url)), ".."), keluar = process.argv[2];
if (!keluar) throw new Error("Folder keluaran belum disebut.");
if (existsSync(keluar) && readdirSync(keluar).length) throw new Error("Folder keluaran harus kosong.");
// Alamat uji yang lama (proyek Cloudflare zoal-uji) hanya mengalihkan ke zoalzede.pages.dev. Cloudflare mengisi CF_PAGES_URL sendiri.
if (process.env.CF_PAGES_URL?.endsWith("zoal-uji.pages.dev")) {
  cpSync(join(akar, "langganan/alihkan"), keluar, { recursive: true });
  console.log("Pengalihan ke zoalzede.pages.dev.");
  process.exit();
}
// Hanya untuk pengujian di komputer sendiri; hasilnya tidak dapat dipakai umum.
const simulator = process.argv[3] === "--simulator";
let { KONFIGURASI, SIMULATOR } = await import(join(akar, "js/pengaturan-firebase.js"));
if (simulator) KONFIGURASI = { apiKey: "uji", authDomain: "127.0.0.1:9099", projectId: "demo-zoal", appId: "uji" };
if (Object.values(KONFIGURASI).some(x => x.includes("BELUM-DIISI"))) throw new Error("js/pengaturan-firebase.js belum diisi.");
if (SIMULATOR !== null) throw new Error("Simulator masih menyala.");

const daftar = ["index.html", "pengelola.html", "bingkai.html", "gaya.css", "jual.css", "situs.webmanifest",
  ...["js", "huruf", "ikon", "jual"].flatMap(f => readdirSync(join(akar, f)).map(n => `${f}/${n}`))];
const berkas = new Map(daftar.map(nama => [nama, readFileSync(join(akar, nama))]));
for (const nama of ["index.html", "pengelola.html"]) {
  const teks = berkas.get(nama).toString();
  if (teks.split("@@AUTH_DOMAIN@@").length !== 2) throw new Error(`Penanda alamat masuk salah di ${nama}.`);
  let baru = teks.replace("@@AUTH_DOMAIN@@", KONFIGURASI.authDomain);
  if (simulator) baru = baru.replace("frame-src 'self' https:", "frame-src 'self' http:").replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8085");
  berkas.set(nama, Buffer.from(baru));
}
if (simulator) berkas.set("js/pengaturan-firebase.js", Buffer.from(`export const KONFIGURASI = ${JSON.stringify(KONFIGURASI)};
export const SIMULATOR = { auth: "http://127.0.0.1:9099", firestore: ["127.0.0.1", 8085] };
`));
const sha = isi => createHash("sha256").update(isi).digest("hex");
const bukanInti = nama => nama.endsWith(".txt") || nama === "pengelola.html" || nama === "js/pengelola.js" || nama.startsWith("jual/");
const inti = [...berkas].filter(([nama]) => !bukanInti(nama)).map(([nama, isi]) => [nama, sha(isi)]).sort((a, b) => a[0] < b[0] ? -1 : 1);
const templat = readFileSync(join(akar, "langganan/sw-templat.js"), "utf8");
const terbitan = sha(JSON.stringify(inti) + templat).slice(0, 12);
berkas.set("sw.js", templat.replace("@@TERBITAN@@", terbitan).replace('"@@INTI@@"', JSON.stringify(inti)));
berkas.set("_headers", "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/sw.js\n  Cache-Control: no-cache\n");
for (const [nama, isi] of berkas) {
  mkdirSync(dirname(join(keluar, nama)), { recursive: true });
  writeFileSync(join(keluar, nama), isi);
}
console.log(`Terbitan ${terbitan}: ${berkas.size} berkas, tanpa bank soal.`);
